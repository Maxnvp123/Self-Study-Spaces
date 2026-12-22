/**
 * Study Spaces Service (Supabase Postgres + Storage implementation)
 *
 * Reads and writes live shared Seattle University study spaces, reviews,
 * 1-click crowd status check-ins, community edits, and user photo galleries.
 */

import { assertSupabase, isSupabaseConfigured } from '../lib/supabase';
import { computeSpotMetrics } from '../utils/scoring.js';
import {
  deleteStoragePhoto,
  uploadSpotPhoto,
} from '../utils/imageUpload.js';
import { findDuplicateSpots } from '../utils/duplicateDetection.js';

function mapReviewRow(row) {
  return {
    id: row.id,
    spotId: row.spot_id,
    userId: row.user_id,
    username: row.username,
    convenience: Number(row.convenience),
    light: Number(row.light),
    wifi: Number(row.wifi),
    availableStatus: row.available_status,
    comfort: Number(row.comfort),
    comment: row.comment || '',
    photoUrl: row.photo_url || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapPhotoRow(row) {
  return {
    id: row.id,
    spotId: row.spot_id,
    userId: row.user_id,
    username: row.username,
    photoUrl: row.photo_url,
    storagePath: row.storage_path,
    caption: row.caption || '',
    createdAt: row.created_at,
  };
}

function mapSpotRow(row) {
  const reviews = (row.reviews || [])
    .map(mapReviewRow)
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
    );

  const photos = (row.spot_photos || [])
    .map(mapPhotoRow)
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const computed = computeSpotMetrics(reviews);
  const liveStatus = row.available_status || computed.availableStatus;

  return {
    id: row.id,
    name: row.name,
    building: row.building,
    floor: row.floor || '',
    description: row.description || '',
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    coverPhotoUrl: row.cover_photo_url || photos[0]?.photoUrl || null,
    availableStatus: liveStatus,
    statusUpdatedAt: row.status_updated_at || null,
    statusUpdatedByUsername: row.status_updated_by_username || null,
    createdBy: row.created_by || null,
    createdByUsername: row.created_by_username || 'redhawk',
    suggestedBy: row.created_by_username || 'redhawk',
    updatedBy: row.updated_by || null,
    updatedByUsername: row.updated_by_username || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    reviews,
    photos,
    metrics: {
      ...computed,
      availableStatus: liveStatus,
    },
  };
}

async function fetchAllMappedSpots() {
  if (!isSupabaseConfigured) return [];
  const client = assertSupabase();

  const { data, error } = await client
    .from('study_spaces')
    .select('*, reviews(*), spot_photos(*)')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Failed to load study spaces.');
  }

  return (data || []).map(mapSpotRow);
}

export const spotsService = {
  async getAllSpots() {
    return fetchAllMappedSpots();
  },

  async getTopSpots(limit = 3) {
    const all = await fetchAllMappedSpots();
    return [...all]
      .sort((a, b) => {
        if (b.metrics.totalScore !== a.metrics.totalScore) {
          return b.metrics.totalScore - a.metrics.totalScore;
        }
        if (b.metrics.reviewCount !== a.metrics.reviewCount) {
          return b.metrics.reviewCount - a.metrics.reviewCount;
        }
        return b.metrics.wifi - a.metrics.wifi;
      })
      .slice(0, limit);
  },

  /**
   * 1-Click Live Crowd Status Check-In
   */
  async updateSpotStatus(spotId, availableStatus, user) {
    if (!user?.id) {
      throw new Error('You must be signed in to update live status.');
    }
    const client = assertSupabase();
    const now = new Date().toISOString();

    const { error } = await client
      .from('study_spaces')
      .update({
        available_status: availableStatus,
        status_updated_at: now,
        status_updated_by_username: user.username,
      })
      .eq('id', spotId);

    if (error) {
      throw new Error(error.message || 'Failed to update status.');
    }

    const spots = await fetchAllMappedSpots();
    const spot = spots.find((s) => s.id === spotId) || null;
    return { spot, spots };
  },

  /**
   * Submit or update (upsert) a user's single review for a spot,
   * optionally attaching a compressed photo.
   */
  async submitRating(spotId, ratingData, user, photoFile = null) {
    if (!user?.id) {
      throw new Error('You must be signed in to submit a rating.');
    }

    const client = assertSupabase();
    const now = new Date().toISOString();

    // Check if user already has a review on this spot (for toast feedback)
    const { data: existingReview } = await client
      .from('reviews')
      .select('id, photo_url')
      .eq('spot_id', spotId)
      .eq('user_id', user.id)
      .maybeSingle();

    const isUpdate = Boolean(existingReview);
    let uploadedPhotoUrl = existingReview?.photo_url || null;

    if (photoFile) {
      const { publicUrl, storagePath } = await uploadSpotPhoto(
        photoFile,
        spotId,
        user.id
      );
      uploadedPhotoUrl = publicUrl;

      await client.from('spot_photos').insert({
        spot_id: spotId,
        user_id: user.id,
        username: user.username,
        photo_url: publicUrl,
        storage_path: storagePath,
        caption: (ratingData.comment || '').trim().slice(0, 140),
      });

      // Set as cover photo if the spot doesn't have one yet
      await client
        .from('study_spaces')
        .update({ cover_photo_url: publicUrl })
        .eq('id', spotId)
        .is('cover_photo_url', null);
    }

    const { error: upsertError } = await client.from('reviews').upsert(
      {
        spot_id: spotId,
        user_id: user.id,
        username: user.username,
        convenience: Number(ratingData.convenience),
        light: Number(ratingData.light),
        wifi: Number(ratingData.wifi),
        available_status: ratingData.availableStatus,
        comfort: Number(ratingData.comfort),
        comment: (ratingData.comment || '').trim(),
        photo_url: uploadedPhotoUrl,
        updated_at: now,
      },
      { onConflict: 'spot_id,user_id' }
    );

    if (upsertError) {
      throw new Error(upsertError.message || 'Failed to save rating.');
    }

    // Keep live spot status fresh with the latest review's crowd check-in
    await client
      .from('study_spaces')
      .update({
        available_status: ratingData.availableStatus,
        status_updated_at: now,
        status_updated_by_username: user.username,
      })
      .eq('id', spotId);

    const spots = await fetchAllMappedSpots();
    const spot = spots.find((s) => s.id === spotId) || null;
    return { spot, spots, isUpdate };
  },

  async deleteRating(spotId, user) {
    if (!user?.id) {
      throw new Error('You must be signed in to delete your review.');
    }

    const client = assertSupabase();
    const { error } = await client
      .from('reviews')
      .delete()
      .eq('spot_id', spotId)
      .eq('user_id', user.id);

    if (error) {
      throw new Error(error.message || 'Failed to delete review.');
    }

    const spots = await fetchAllMappedSpots();
    const spot = spots.find((s) => s.id === spotId) || null;
    return { spot, spots };
  },

  /**
   * Create a brand-new Seattle U study space with optional cover photo & initial 50-pt rating
   */
  async suggestSpot(spotData, initialRating, user, coverPhotoFile = null) {
    if (!user?.id) {
      throw new Error('You must be signed in to suggest a study space.');
    }

    const name = (spotData.name || '').trim();
    const building = (spotData.building || '').trim();
    const floor = (spotData.floor || '').trim() || 'Main Floor';
    const description = (spotData.description || '').trim();

    if (!name) throw new Error('Please enter a study space name.');
    if (!building) throw new Error('Please enter the building name.');

    const client = assertSupabase();

    // Prevent exact duplicate spots at the service layer as well
    const existingSpaces = await fetchAllMappedSpots();
    const duplicateMatches = findDuplicateSpots(
      { name, building, floor },
      existingSpaces
    );
    const exactMatch = duplicateMatches.find((m) => m.severity === 'exact');
    if (exactMatch) {
      throw new Error(
        `"${exactMatch.spot.name}" already exists in the guide. Please rate or edit the existing spot instead.`
      );
    }

    const now = new Date().toISOString();

    const { data: createdSpot, error: createError } = await client
      .from('study_spaces')
      .insert({
        name,
        building,
        floor,
        description,
        amenities: Array.isArray(spotData.amenities) ? spotData.amenities : [],
        available_status: initialRating.availableStatus,
        status_updated_at: now,
        status_updated_by_username: user.username,
        created_by: user.id,
        created_by_username: user.username,
        created_at: now,
        updated_at: now,
      })
      .select('id')
      .single();

    if (createError || !createdSpot) {
      throw new Error(createError?.message || 'Failed to create study space.');
    }

    let coverPhotoUrl = null;
    if (coverPhotoFile) {
      const { publicUrl, storagePath } = await uploadSpotPhoto(
        coverPhotoFile,
        createdSpot.id,
        user.id
      );
      coverPhotoUrl = publicUrl;

      await client
        .from('study_spaces')
        .update({ cover_photo_url: publicUrl })
        .eq('id', createdSpot.id);

      await client.from('spot_photos').insert({
        spot_id: createdSpot.id,
        user_id: user.id,
        username: user.username,
        photo_url: publicUrl,
        storage_path: storagePath,
        caption: `${name} — cover photo`,
      });
    }

    const { error: reviewError } = await client.from('reviews').insert({
      spot_id: createdSpot.id,
      user_id: user.id,
      username: user.username,
      convenience: Number(initialRating.convenience),
      light: Number(initialRating.light),
      wifi: Number(initialRating.wifi),
      available_status: initialRating.availableStatus,
      comfort: Number(initialRating.comfort),
      comment: (initialRating.comment || '').trim(),
      photo_url: coverPhotoUrl,
      created_at: now,
      updated_at: now,
    });

    if (reviewError) {
      throw new Error(
        reviewError.message || 'Spot created, but initial rating failed.'
      );
    }

    const spots = await fetchAllMappedSpots();
    const spot = spots.find((s) => s.id === createdSpot.id) || null;
    return { spot, spots };
  },

  /**
   * Community Edit Spot (Name, Building/Floor, Description, Amenities, Cover Photo)
   */
  async updateSpot(spotId, updates, user, newCoverPhotoFile = null) {
    if (!user?.id) {
      throw new Error('You must be signed in to edit a study space.');
    }

    const name = (updates.name || '').trim();
    const building = (updates.building || '').trim();
    const floor = (updates.floor || '').trim() || 'Main Floor';
    const description = (updates.description || '').trim();

    if (!name) throw new Error('Study space name is required.');
    if (!building) throw new Error('Building name is required.');

    const client = assertSupabase();
    const now = new Date().toISOString();

    const payload = {
      name,
      building,
      floor,
      description,
      amenities: Array.isArray(updates.amenities) ? updates.amenities : [],
      updated_by: user.id,
      updated_by_username: user.username,
      updated_at: now,
    };

    if (newCoverPhotoFile) {
      const { publicUrl, storagePath } = await uploadSpotPhoto(
        newCoverPhotoFile,
        spotId,
        user.id
      );
      payload.cover_photo_url = publicUrl;

      await client.from('spot_photos').insert({
        spot_id: spotId,
        user_id: user.id,
        username: user.username,
        photo_url: publicUrl,
        storage_path: storagePath,
        caption: `Updated cover photo`,
      });
    }

    const { error } = await client
      .from('study_spaces')
      .update(payload)
      .eq('id', spotId);

    if (error) {
      throw new Error(error.message || 'Failed to update study space.');
    }

    const spots = await fetchAllMappedSpots();
    const spot = spots.find((s) => s.id === spotId) || null;
    return { spot, spots };
  },

  /**
   * Upload a photo directly into a spot's Photo Gallery
   */
  async addSpotPhoto(spotId, file, caption, user) {
    if (!user?.id) {
      throw new Error('You must be signed in to upload photos.');
    }

    const client = assertSupabase();
    const { publicUrl, storagePath } = await uploadSpotPhoto(
      file,
      spotId,
      user.id
    );

    const { error: insertError } = await client.from('spot_photos').insert({
      spot_id: spotId,
      user_id: user.id,
      username: user.username,
      photo_url: publicUrl,
      storage_path: storagePath,
      caption: (caption || '').trim().slice(0, 140),
    });

    if (insertError) {
      // Best-effort cleanup of orphaned storage file
      await deleteStoragePhoto(storagePath).catch(() => {});
      throw new Error(insertError.message || 'Failed to save photo record.');
    }

    // Set as cover photo if none exists yet
    await client
      .from('study_spaces')
      .update({ cover_photo_url: publicUrl })
      .eq('id', spotId)
      .is('cover_photo_url', null);

    const spots = await fetchAllMappedSpots();
    const spot = spots.find((s) => s.id === spotId) || null;
    return { spot, spots };
  },

  /**
   * Delete a photo uploaded by the current user
   */
  async deleteSpotPhoto(photo, spot, user) {
    if (!user?.id) {
      throw new Error('You must be signed in to delete photos.');
    }
    if (photo.userId !== user.id) {
      throw new Error('You can only delete photos you uploaded.');
    }

    const client = assertSupabase();

    // Remove from storage first
    if (photo.storagePath) {
      await deleteStoragePhoto(photo.storagePath).catch(() => {});
    }

    const { error } = await client
      .from('spot_photos')
      .delete()
      .eq('id', photo.id)
      .eq('user_id', user.id);

    if (error) {
      throw new Error(error.message || 'Failed to delete photo.');
    }

    // If this photo was the cover photo, promote the next available gallery photo or clear it
    if (spot && spot.coverPhotoUrl === photo.photoUrl) {
      const nextPhoto = (spot.photos || []).find((p) => p.id !== photo.id);
      await client
        .from('study_spaces')
        .update({ cover_photo_url: nextPhoto?.photoUrl || null })
        .eq('id', spot.id);
    }

    const spots = await fetchAllMappedSpots();
    const updatedSpot = spots.find((s) => s.id === photo.spotId) || null;
    return { spot: updatedSpot, spots };
  },
};

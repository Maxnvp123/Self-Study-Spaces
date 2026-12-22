/**
 * Authentication Service (Supabase Auth + public.profiles)
 *
 * Keeps the UI strictly Username + Password only by mapping normalized
 * usernames to an internal synthetic email `${username}@sss.local`.
 * Never exposes the synthetic email to UI components.
 */

import { assertSupabase, isSupabaseConfigured, supabase } from '../lib/supabase';

const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;
const SYNTHETIC_DOMAIN = 'sss.local';

export function normalizeUsername(username) {
  return (username || '').trim().toLowerCase();
}

function toSyntheticEmail(username) {
  return `${normalizeUsername(username)}@${SYNTHETIC_DOMAIN}`;
}

export function validateUsername(username) {
  const trimmed = (username || '').trim();
  if (!trimmed) {
    return 'Please choose a username.';
  }
  if (trimmed.length < 3 || trimmed.length > 20) {
    return 'Username must be between 3 and 20 characters.';
  }
  if (!USERNAME_REGEX.test(trimmed)) {
    return 'Use only letters, numbers, and underscores (a–z, 0–9, _).';
  }
  return null;
}

export function validatePassword(password) {
  if (!password) {
    return 'Please enter a password.';
  }
  if (password.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  return null;
}

async function resolvePublicUser(authUser) {
  if (!authUser || !supabase) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, username, first_name, created_at')
    .eq('id', authUser.id)
    .maybeSingle();

  const metaFirstName = (authUser.user_metadata?.first_name || '').trim();

  if (profile?.username) {
    return {
      id: profile.id,
      username: profile.username,
      firstName: (profile.first_name || metaFirstName || '').trim(),
      createdAt: profile.created_at,
    };
  }

  // Fallback to metadata if trigger is still settling or first_name column not yet migrated
  const { data: basicProfile } = await supabase
    .from('profiles')
    .select('id, username, created_at')
    .eq('id', authUser.id)
    .maybeSingle();

  const fallbackUsername =
    basicProfile?.username ||
    normalizeUsername(authUser.user_metadata?.username) ||
    normalizeUsername((authUser.email || '').split('@')[0]);

  return {
    id: authUser.id,
    username: fallbackUsername || 'redhawk',
    firstName: metaFirstName,
    createdAt: basicProfile?.created_at || authUser.created_at,
  };
}

export const authService = {
  async initialize() {
    // No local seeding required with Supabase Auth
    return isSupabaseConfigured;
  },

  async isUsernameAvailable(username) {
    if (!isSupabaseConfigured || !supabase) return true;
    const normalized = normalizeUsername(username);
    if (!normalized) return false;

    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .ilike('username', normalized)
      .limit(1);

    if (error) {
      return true;
    }
    return !data || data.length === 0;
  },

  async signUp({ username, password, firstName = '' }) {
    const client = assertSupabase();
    const normalized = normalizeUsername(username);
    const cleanedFirstName = (firstName || '').trim().slice(0, 30);

    const usernameError = validateUsername(normalized);
    if (usernameError) {
      throw new Error(usernameError);
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      throw new Error(passwordError);
    }

    // Check case-insensitive uniqueness in profiles first for an instant clear error
    const available = await this.isUsernameAvailable(normalized);
    if (!available) {
      throw new Error('Username already taken');
    }

    const { data, error } = await client.auth.signUp({
      email: toSyntheticEmail(normalized),
      password,
      options: {
        data: {
          username: normalized,
          first_name: cleanedFirstName,
        },
      },
    });

    if (error) {
      const msg = (error.message || '').toLowerCase();
      if (
        msg.includes('already registered') ||
        msg.includes('already exists') ||
        msg.includes('duplicate')
      ) {
        throw new Error('Username already taken');
      }
      if (msg.includes('password')) {
        throw new Error('Password must be at least 6 characters.');
      }
      throw new Error(error.message || 'Could not create account.');
    }

    if (!data.user) {
      throw new Error('Could not create account. Please try again.');
    }

    // If Supabase still has Confirm Email enabled, inform clearly
    if (!data.session) {
      throw new Error(
        'Account created, but email confirmation is enabled in Supabase Auth settings. Disable "Confirm email" in your Supabase Dashboard to allow instant username sign-up.'
      );
    }

    // Ensure profile row exists and includes first_name (best-effort if column exists)
    const { error: upsertErr } = await client
      .from('profiles')
      .upsert(
        {
          id: data.user.id,
          username: normalized,
          first_name: cleanedFirstName,
        },
        { onConflict: 'id' }
      );

    if (upsertErr) {
      await client
        .from('profiles')
        .upsert(
          { id: data.user.id, username: normalized },
          { onConflict: 'id', ignoreDuplicates: true }
        );
    }

    return {
      id: data.user.id,
      username: normalized,
      firstName: cleanedFirstName,
      createdAt: data.user.created_at,
    };
  },

  async updateFirstName(userId, firstName) {
    const cleanedFirstName = (firstName || '').trim().slice(0, 30);
    if (!supabase || !userId) return cleanedFirstName;

    // Save to Supabase Auth user metadata (always works even before SQL migration)
    await supabase.auth.updateUser({
      data: { first_name: cleanedFirstName },
    });

    // Also update profiles.first_name when the column is present
    await supabase
      .from('profiles')
      .update({ first_name: cleanedFirstName })
      .eq('id', userId);

    return cleanedFirstName;
  },

  async login({ username, password }) {
    const client = assertSupabase();
    const normalized = normalizeUsername(username);

    if (!normalized) {
      throw new Error('Please enter your username.');
    }
    if (!password) {
      throw new Error('Please enter your password.');
    }

    const { data, error } = await client.auth.signInWithPassword({
      email: toSyntheticEmail(normalized),
      password,
    });

    if (error) {
      const msg = (error.message || '').toLowerCase();
      if (
        msg.includes('invalid login credentials') ||
        msg.includes('invalid')
      ) {
        throw new Error('Invalid username or password.');
      }
      throw new Error(error.message || 'Could not sign in.');
    }

    return resolvePublicUser(data.user);
  },

  async logout() {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(error.message || 'Failed to log out.');
    }
  },

  async getCurrentUser() {
    if (!supabase) return null;
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) return null;
    return resolvePublicUser(session.user);
  },

  onAuthStateChange(callback) {
    if (!supabase) return () => {};
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!session?.user) {
        callback(null);
        return;
      }
      const publicUser = await resolvePublicUser(session.user);
      callback(publicUser);
    });

    return () => subscription.unsubscribe();
  },
};

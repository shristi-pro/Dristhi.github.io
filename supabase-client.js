(function () {
  const config = window.DRISHTI_SUPABASE_CONFIG;
  if (!window.supabase || !config || !config.url || !config.publishableKey) {
    throw new Error('Supabase client configuration is missing.');
  }

  window.drishtiSupabase = window.supabase.createClient(config.url, config.publishableKey, {
    auth: {
      storage: window.sessionStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true
    }
  });
})();

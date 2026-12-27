// The web app saves files through window.claude.use('downloads').
// In the Android app they go to the phone's Downloads folder instead.
{
  const base64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
  const downloads = { save: async ({ filename, data }) => { if (!window.QirosophyAndroid.save(filename, data.type || 'application/octet-stream', await base64(data))) throw new Error('not saved'); } };
  window.claude = { use: async name => name === 'downloads' ? downloads : null };
}

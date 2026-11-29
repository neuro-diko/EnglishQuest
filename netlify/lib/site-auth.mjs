export function hasSitePassword(request, password) {
  if (!password) return false;
  const header = request.headers.get('authorization') ?? '';
  if (header.startsWith('Basic ')) {
    try {
      const decoded = atob(header.slice(6));
      const separator = decoded.indexOf(':');
      if (separator < 0) return false;
      const given = decoded.slice(separator + 1);
      if (given.length === password.length) {
        let diff = 0;
        for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ password.charCodeAt(i);
        if (diff === 0) return true;
      }
    } catch {}
  }
  return false;
}

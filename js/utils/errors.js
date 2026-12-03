export function userError(err, fallback = 'Ocurrió un problema. Inténtalo de nuevo.') {
  if (err && err.name === 'Error' && typeof err.message === 'string' && err.message.trim()) {
    return err.message;
  }
  return fallback;
}

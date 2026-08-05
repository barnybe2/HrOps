import { jwtDecode } from 'jwt-decode';

type JwtPayload = {
  exp?: number;
};

export function isTokenExpired(
  token: string,
  bufferMs = 30_000,
) {
  try {
    const decoded =
      jwtDecode<JwtPayload>(token);

    if (!decoded.exp) {
      return false;
    }

    return (
      decoded.exp * 1000 <=
      Date.now() + bufferMs
    );
  } catch {
    return true;
  }
}
/** Cookie names, shared by the proxy and server modules. `__Host-` requires HTTPS. */
const secure = process.env.NODE_ENV === "production";

export const ADMIN_COOKIE = secure ? "__Host-wedding-admin" : "wedding-admin";
export const GUEST_COOKIE = secure ? "__Host-wedding-guest" : "wedding-guest";

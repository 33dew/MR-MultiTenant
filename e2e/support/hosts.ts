const domain = process.env.APP_DOMAIN ?? "multitenant.localhost";

export const hosts = {
  main: `http://${domain}`,
  auto: `http://auto.${domain}`,
  toys: `http://zabawki.${domain}`,
  admin: `http://admin.${domain}`,
  mail: `http://mail.${domain}`,
} as const;

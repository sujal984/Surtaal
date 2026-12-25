import { networkInterfaces } from "node:os";
const localAddresses = Object.values(networkInterfaces()).flatMap((entries) =>
  (entries ?? [])
    .filter((entry) => !entry.internal && entry.family === "IPv4")
    .map((entry) => entry.address),
);
export default {
  devIndicators: false,
  allowedDevOrigins: localAddresses,
};

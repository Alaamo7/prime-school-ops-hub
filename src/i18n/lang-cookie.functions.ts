import { createServerFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";

/** Reads the saved language during server rendering so the first HTML is already in that language. */
export const getLangCookie = createServerFn({ method: "GET" }).handler(async () => {
  const v = getCookie("itsd_lang");
  return v === "ar" ? "ar" : "en";
});

import { aboutTemplate } from "./about";
import { blogTemplate } from "./blog";
import { careersTemplate } from "./careers";
import { contactTemplate } from "./contact";
import { homeTemplate } from "./home";
import { servicesTemplate } from "./services";
import { workTemplate } from "./work";

/** Every page built from sections, in admin menu order. */
export const pageTemplates = {
  home: homeTemplate,
  about: aboutTemplate,
  services: servicesTemplate,
  work: workTemplate,
  blog: blogTemplate,
  careers: careersTemplate,
  contact: contactTemplate,
} as const;

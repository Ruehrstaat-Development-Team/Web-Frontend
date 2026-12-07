import { LucideArrowLeftRight, LucideConstruction, LucideFileArchive, LucideHome, LucideImages, LucideRocket, LucideShieldUser, LucideUsers } from "@lucide/vue";

export default () => {
  const items: SidebarMenuItem[] = [
    {
      title: "layout-default.menu.home",
      icon: LucideHome,
      location: { name: "index" },
      urlCompare: "index",
    },
    {
      title: "layout-default.menu.carrier",
      icon: LucideRocket,
      location: { name: "carrier" },
      urlCompare: "carrier",
    },
    {
      title: "layout-default.menu.information",
      icon: LucideFileArchive,
      location: { name: "information" },
      urlCompare: "information",
    },
    {
      title: "layout-default.menu.commanders",
      icon: LucideUsers,
      location: { name: "commanders" },
      urlCompare: "commanders",
    },
    {
      title: "layout-default.menu.gallery",
      icon: LucideImages,
      location: { name: "gallery" },
      urlCompare: "gallery",
    },
    {
      title: "layout-default.menu.colonisation",
      icon: LucideConstruction,
      location: { name: "colonisation" },
      urlCompare: "colonisation",
      membersOnly: true,
    },
    {
      title: "layout-default.menu.admin",
      icon: LucideShieldUser,
      location: { name: "admin" },
      urlCompare: "admin",
      adminOnly: true,
    },
  ];
  const bottomItems: SidebarMenuItem[] = [
    {
      title: "layout-default.menu.connector",
      icon: LucideArrowLeftRight,
      location: { name: "desktop-journal" },
      urlCompare: "desktop",
    },
  ];
  return {
    items,
    bottomItems,
  };
};

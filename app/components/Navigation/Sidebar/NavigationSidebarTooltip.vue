<template>
  <Tooltip ignore-non-keyboard-focus>
    <TooltipTrigger as-child>
      <slot />
    </TooltipTrigger>
    <TooltipContent side="right" align="center" :hidden="hidden">
      <slot name="content" />
    </TooltipContent>
  </Tooltip>
</template>

<script lang="ts" setup>
import { useSidebar } from "@/components/ui/sidebar";

/**
 * The collapsed-rail tooltip of the sidebar's own rows (account, theme, language), like the one
 * SidebarMenuButton gives menu items: it says what the icon is, and only while the labels are hidden.
 * Outside a sidebar (the centred layout) it never shows. Focus opens it only from the keyboard, so
 * focus coming back after a menu was used with the mouse doesn't leave it hanging there.
 */
const sidebar = useSidebar(null);
const hidden = computed(() => !sidebar || sidebar.state.value !== "collapsed" || sidebar.isMobile.value);
</script>

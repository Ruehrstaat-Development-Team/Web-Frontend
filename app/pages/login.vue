<template>
  <Tabs :model-value="tab" @update:model-value="(value) => selectTab(value as LoginTab)">
    <TabsList class="grid w-full grid-cols-2">
      <TabsTrigger value="login">{{ $t("menu.login") }}</TabsTrigger>
      <TabsTrigger value="register">{{ $t("menu.register") }}</TabsTrigger>
    </TabsList>
    <TabsContent value="login" class="mt-6">
      <FormLogin />
    </TabsContent>
    <TabsContent value="register" class="mt-6">
      <FormLoginRegister @done="selectTab('login')" />
    </TabsContent>
  </Tabs>
</template>

<script lang="ts" setup>
type LoginTab = "login" | "register";

definePageMeta({
  layout: "centered",
  middleware: ["guest"],
});

const route = useRoute();
const router = useRouter();
const { $ts } = useI18n();

useHead({
  title: () => `${$ts("title")} | Ruehrstaat Squadron`,
  meta: [{ name: "description", content: () => $ts("description") }],
});

// ?tab=register makes the register form linkable; other query params (redirect) are kept.
const tab = computed<LoginTab>(() => (route.query.tab === "register" ? "register" : "login"));

function selectTab(value: LoginTab) {
  router.replace({ query: { ...route.query, tab: value === "register" ? "register" : undefined } });
}
</script>

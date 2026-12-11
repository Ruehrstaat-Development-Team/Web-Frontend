import { defineStore } from "pinia";

export const useVolatileStore = defineStore("volatile", {
  state: () => ({ pendingRequests: 0 }),
  getters: {
    loading: (state) => state.pendingRequests > 0,
  },
  actions: {
    beginRequest() {
      this.pendingRequests++;
    },
    endRequest() {
      this.pendingRequests = Math.max(0, this.pendingRequests - 1);
    },
  },
  persist: false,
});

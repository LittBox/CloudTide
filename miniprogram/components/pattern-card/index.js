Component({
  properties: {
    pattern: {
      type: Object,
      value: {},
    },
    showActions: {
      type: Boolean,
      value: false,
    },
    showCounts: {
      type: Boolean,
      value: false,
    },
    mode: {
      type: String,
      value: "full",
    },
  },
  methods: {
    onPreview(e) {
      const url = e.currentTarget.dataset.url;
      this.triggerEvent("preview", { url });
    },
    onFavorite(e) {
      const id = e.currentTarget.dataset.id;
      this.triggerEvent("favorite", { id });
    },
  },
});

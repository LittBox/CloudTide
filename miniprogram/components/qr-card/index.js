Component({
  properties: {
    item: {
      type: Object,
      value: {},
    },
  },
  methods: {
    onPreview(e) {
      const url = e.currentTarget.dataset.url;
      this.triggerEvent("preview", { url });
    },
  },
});

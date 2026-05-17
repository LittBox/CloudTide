Component({
  properties: {
    categories: {
      type: Array,
      value: [],
    },
    current: {
      type: String,
      value: "",
    },
  },
  methods: {
    onSelect(e) {
      const name = e.currentTarget.dataset.name;
      this.triggerEvent("change", { name });
    },
  },
});

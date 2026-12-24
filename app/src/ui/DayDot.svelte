<script lang="ts">
  // The day sticker of a professional kitchen: every weekday has its own colour (Monday blue … Sunday black),
  // so a box in the fridge is read from across the room. Used wherever a dish has a day.
  import { dloc } from "../core/i18n.svelte";
  let { date, size = 34 }: { date: Date; size?: number } = $props();
  const d = $derived(date.getDay());
  const s = $derived(date.toLocaleDateString(dloc(), { weekday: "short" }).replace(".", ""));
</script>
<span class="dd" class:dark={d === 2 || d === 6} style:--c="var(--d{d})" style:--s="{size}px">{s}</span>
<style>
  .dd { flex: none; display: inline-grid; place-items: center; box-sizing: border-box; min-width: var(--s); padding: 0 3px; height: var(--s); border-radius: 3px; background: var(--c); color: #fff; font: 700 calc(var(--s) * .4)/1 var(--f-body); font-stretch: 80%; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .16); text-transform: capitalize; }
  .dark { color: #1A1C1F; }
</style>

<script lang="ts">
  // Ink dish illustration, drawn straight on the surface (no disc: a grey circle around every picture looked like a stock avatar).
  import { dishImg, ROOT } from "../core/catalog";
  let { kind, size = 56, art = "" }: { kind: string; size?: number; art?: string } = $props();
  // without a network a drawing this phone has never shown leaves a quiet empty place, not the browser's broken picture
  const show = (o: number) => (e: Event) => { (e.currentTarget as HTMLElement).style.opacity = o ? "" : "0"; };
</script>
<span class="dish" style="width:{size}px;height:{size}px"><img src={art ? `${ROOT}img/dish/${art}.webp` : dishImg(kind)} alt="" width={size} height={size} loading="lazy" decoding="async" onerror={show(0)} onload={show(1)} /></span>
<style>
.dish { flex: none; display: grid; place-items: center; filter: var(--dish-f); }
  img { width: 112%; height: 112%; max-width: none; object-fit: contain; }
</style>

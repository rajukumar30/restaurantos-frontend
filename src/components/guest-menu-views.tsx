"use client";

import {guestMenuMatches} from "@/lib/guest-menu";
import {Check, Clock3, List, Minus, Plus, Search, Utensils, X} from "lucide-react";
import {GuestBrandDetails, GuestBrandHero} from "@/components/guest-branding";
import {GuestFeaturedDishCard, GuestMenuDishCard, SoldOutLabel, type GuestDish} from "@/components/guest-dish-card";
import GuestDishDetailPhoto from "@/components/guest-dish-detail-photo";
import type {Branding} from "@/lib/guest-branding";

export type GuestMenuCategory = {id: string; name: string; items: GuestDish[]};
type Dishes = {
  branding: Branding;
  locationLabel?: string;
  cart: Record<string, number>;
  onOpen: (item: GuestDish) => void;
  onChange: (id: string, delta: number) => void;
  readOnly?: boolean;
};

export function GuestMenuHome({branding, locationLabel, cart, onOpen, onChange, items, onExplore, selfService = false, readOnly}:
  Dishes & {items: GuestDish[]; onExplore: () => void; selfService?: boolean}) {
  return <section className="mx-auto max-w-xl">
    <GuestBrandHero branding={branding} tableName={locationLabel} onExplore={onExplore}/>
    {branding.showFeatured && <>
      <div className="mt-7 flex items-end justify-between gap-2">
        <div><p className="text-[10px] font-semibold uppercase tracking-[.15em] text-[var(--guest-link)]">From our kitchen</p>
          <h2 className="mt-1 text-xl font-bold">Explore the menu</h2></div>
        <button type="button" onClick={onExplore} className="text-xs font-bold text-[var(--guest-link)]">See all dishes →</button>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {items.slice(0, 4).map(item => <GuestFeaturedDishCard key={item.id} item={item} quantity={cart[item.id] ?? 0}
          onOpen={() => onOpen(item)} onChange={delta => onChange(item.id, delta)} readOnly={readOnly}/>)}
      </div>
    </>}
    <GuestBrandDetails branding={branding}/>
    <div className="mt-8 rounded-[var(--guest-radius)] bg-[var(--guest-tint)] p-5">
      <h2 className="text-base font-extrabold text-[var(--guest-text)]">Ordering made easy</h2>
      <p className="mt-2 text-sm leading-6 text-[var(--guest-muted)]">{selfService
        ? "Order and pay online, sit at any free table, and collect your food at the counter when it’s ready."
        : "Explore dishes, add your favourites, and track every order right here from your table."}</p>
      <button type="button" onClick={onExplore} className="mt-4 rounded-xl bg-[var(--guest-accent)] px-5 py-3 text-sm font-bold text-[var(--guest-accent-text)]">Browse menu</button>
    </div>
  </section>;
}

export function GuestMenuBrowse({branding, locationLabel, cart, onOpen, onChange, categories, search, onSearch, activeCategory, onCategory, selfService = false, readOnly, showHero = true}:
  Dishes & {categories: GuestMenuCategory[]; search: string; onSearch: (value: string) => void; activeCategory: string; onCategory: (id: string) => void; selfService?: boolean; showHero?: boolean}) {
  const sections = categories.filter(category => category.items.length > 0);
  const selectedCategory = sections.some(category => category.id === activeCategory) ? activeCategory : "all";
  const results = sections.filter(category => selectedCategory === "all" || category.id === selectedCategory)
    .map(category => ({category, dishes: category.items.filter(item => guestMenuMatches(search, item))}))
    .filter(result => result.dishes.length > 0);

  return <>
    {showHero && <GuestBrandHero branding={branding} tableName={locationLabel} compact
      fallbackText={selfService ? "Explore our menu and order for counter collection." : undefined}/>}
    <div id="guest-menu"/>
    <label className="mb-4 flex items-center gap-3 rounded-[var(--guest-radius)] border border-[var(--guest-border)] bg-[var(--guest-surface)] px-4 py-3">
      <Search size={19} className="text-[var(--guest-muted)]"/>
      <input aria-label="Search dishes" value={search} onChange={event => onSearch(event.target.value)}
        placeholder="What are you craving?" className="w-full bg-transparent text-sm outline-none"/>
    </label>
    <div className="mb-7 flex gap-2 overflow-x-auto pb-2">
      {[{id: "all", name: "All dishes"}, ...sections].map(category => <button key={category.id} type="button" onClick={() => onCategory(category.id)} aria-pressed={selectedCategory === category.id}
        className={`whitespace-nowrap rounded-full font-bold ${category.id === "all" ? "px-4 py-2 text-xs" : "px-5 py-2 text-sm"} ${selectedCategory === category.id ? "bg-[var(--guest-accent)] text-[var(--guest-accent-text)]" : "border bg-[var(--guest-surface)]"}`}>{category.name}</button>)}
    </div>
    {results.map(({category, dishes}) => <section key={category.id} className="mb-9">
      <div className="mb-4 flex items-center gap-3">
        <h2 className="min-w-0 text-lg font-bold tracking-tight text-[var(--guest-text)]">{category.name}</h2>
        <span className="h-px flex-1 bg-[var(--guest-border)]"/>
        <span className="text-[11px] font-semibold text-[var(--guest-muted)]">{dishes.length} {dishes.length === 1 ? "item" : "items"}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-5 sm:gap-y-6">
        {dishes.map(item => <GuestMenuDishCard key={item.id} item={item} quantity={cart[item.id] ?? 0}
          onOpen={() => onOpen(item)} onChange={delta => onChange(item.id, delta)} readOnly={readOnly}/>)}
      </div>
    </section>)}
    {!results.length && <div className="panel py-12 text-center text-sm text-[var(--guest-muted)]">
      {sections.length ? "No dishes match your search." : "No items are currently available at this branch."}
    </div>}
  </>;
}

export function GuestMenuCategories({categories, items, activeCategory, open, onOpen, onClose, onSelect}: {
  categories: GuestMenuCategory[]; items: GuestDish[]; activeCategory: string; open: boolean;
  onOpen: () => void; onClose: () => void; onSelect: (id: string) => void;
}) {
  return <>
    <button type="button" aria-label="Browse categories" onClick={onOpen}
      className="fixed bottom-[calc(160px+env(safe-area-inset-bottom))] right-4 z-30 flex items-center gap-2 rounded-full bg-[var(--guest-accent)] px-5 py-3 text-sm font-bold text-[var(--guest-accent-text)] shadow-xl"><List size={18}/> Categories</button>
    {open && <div className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--guest-overlay)]" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-label="Menu categories" onClick={event => event.stopPropagation()}
        className="max-h-[80dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[var(--guest-surface)] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-black">Explore categories</h2>
          <button type="button" aria-label="Close categories" onClick={onClose}><X/></button>
        </div>
        {[{id: "all", name: "All dishes", items}, ...categories].filter(category => category.items.length > 0)
          .map(category => <button key={category.id} type="button" onClick={() => onSelect(category.id)}
            className="flex w-full items-center justify-between border-b border-[var(--guest-border)] py-4 text-left font-semibold">
            <span>{category.name} <span className="ml-2 text-xs font-normal text-[var(--guest-muted)]">{category.items.length} dishes</span></span>
            {activeCategory === category.id && <Check size={17}/>}
          </button>)}
      </section>
    </div>}
  </>;
}

export function GuestDishDetails({item, quantity, onChange, onClose, readOnly = false}: {
  item: GuestDish; quantity: number; readOnly?: boolean; onChange: (delta: number) => void; onClose: () => void;
}) {
  const vegetarian = item.dietaryType === "VEG";
  const egg = item.dietaryType === "EGG";
  const dietLabel = vegetarian ? "Vegetarian" : egg ? "Contains egg" : "Non-vegetarian";
  return <div onClick={onClose} className="fixed inset-0 z-[60] flex items-end justify-center bg-[var(--guest-overlay)] p-0 sm:items-center sm:p-4">
    <section role="dialog" aria-modal="true" aria-label={item.name} onClick={event => event.stopPropagation()}
      className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-[var(--guest-surface)] pb-6 sm:rounded-[var(--guest-radius)]">
      <div className="relative aspect-[16/10] bg-gradient-to-br from-[var(--guest-soft)] to-[var(--guest-tint)]">
        {item.imageUrl ? <GuestDishDetailPhoto key={item.id} url={item.imageUrl} name={item.name}/> :
          <div className="flex h-full items-center justify-center"><Utensils size={64} className="text-[var(--guest-muted)]"/></div>}
        <button type="button" aria-label="Close dish details" onClick={onClose} className="absolute right-4 top-4 rounded-full bg-[var(--guest-surface)] p-2 shadow-lg"><X size={19}/></button>
      </div>
      <div className="px-5 pt-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="min-w-0 flex-1 text-2xl font-black text-[var(--guest-text)]">{item.name}</h2>
          <span role="img" aria-label={dietLabel} title={dietLabel} className={`grid h-[17px] w-[17px] shrink-0 place-items-center rounded-[2px] border-2 ${vegetarian ? "border-[#238c4a]" : egg ? "border-[#eab308]" : "border-[#b43c34]"}`}>
            <span className={`h-[7px] w-[7px] rounded-full ${vegetarian ? "bg-[#238c4a]" : egg ? "bg-[#eab308]" : "bg-[#b43c34]"}`}/>
          </span>
        </div>
        <p className="mt-2 text-sm leading-6 text-[var(--guest-muted)]">{item.description || "Freshly prepared by the restaurant."}</p>
        <div className="mt-4 flex items-center gap-4 text-sm text-[var(--guest-muted)]">
          <span><Clock3 size={15} className="mr-1 inline"/>{item.prepTimeMinutes} min</span><span>{dietLabel}</span>
        </div>
        <div className="mt-6 flex items-center justify-between">
          <span className="text-xl font-extrabold">₹{Number(item.price).toFixed(2)}</span>
          {item.available === false ? <SoldOutLabel/> : readOnly ? null : quantity === 0 ?
            <button type="button" onClick={() => onChange(1)} className="rounded-xl bg-[var(--guest-accent)] px-7 py-3 text-sm font-bold text-[var(--guest-accent-text)]">Add to cart +</button> :
            <div className="flex items-center gap-5 rounded-xl bg-[var(--guest-accent)] px-4 py-3 font-bold text-[var(--guest-accent-text)]">
              <button type="button" onClick={() => onChange(-1)} aria-label="Remove one"><Minus size={18}/></button>
              {quantity}
              <button type="button" onClick={() => onChange(1)} disabled={quantity >= 20} aria-label="Add one"><Plus size={18}/></button>
            </div>}
        </div>
      </div>
    </section>
  </div>;
}

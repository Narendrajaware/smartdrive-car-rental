import {
  Filter,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

interface SearchBarProps {
  brands: string[];
  brand: string;
  onBrandChange: (brand: string) => void;
  search: string;
  onSearchChange: (search: string) => void;
  sort: string;
  onSortChange: (sort: string) => void;
  availableOnly: boolean;
  onAvailableOnlyChange: (availableOnly: boolean) => void;
  resultCount: number;
  loading: boolean;
}

export function SearchBar({
  brands,
  brand,
  onBrandChange,
  search,
  onSearchChange,
  sort,
  onSortChange,
  availableOnly,
  onAvailableOnlyChange,
  resultCount,
  loading,
}: SearchBarProps) {
  return (
    <>
      <div className="fleet-toolbar">
        <label className="search-field">
          <Search size={18} />
          <input
            aria-label="Search cars"
            type="search"
            placeholder="Search makes or models..."
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
          <kbd>⌘ K</kbd>
        </label>
        <label className="select-field">
          <Filter size={16} />
          <select
            aria-label="Filter by brand"
            value={brand}
            onChange={(event) => onBrandChange(event.target.value)}
          >
            {brands.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <label className="select-field">
          <SlidersHorizontal size={16} />
          <select
            aria-label="Sort cars"
            value={sort}
            onChange={(event) => onSortChange(event.target.value)}
          >
            <option value="recommended">Recommended</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="name">Name: A to Z</option>
          </select>
        </label>
        <button
          type="button"
          className={`filter-toggle${availableOnly ? " is-active" : ""}`}
          onClick={() => onAvailableOnlyChange(!availableOnly)}
        >
          <span className="toggle-dot" /> Available only
        </button>
      </div>
      <div className="fleet-results">
        <span>{loading ? "Finding your ride..." : `${resultCount} vehicles to explore`}</span>
        {brand !== "All brands" && (
          <button type="button" onClick={() => onBrandChange("All brands")}>
            Clear filters <X size={14} />
          </button>
        )}
      </div>
    </>
  );
}

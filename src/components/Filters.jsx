import { useState, useEffect, useRef } from 'react';
import './Filters.css';

export default function Filters({ filters, onFilterChange, filterOptions }) {
  const [openDropdown, setOpenDropdown] = useState(null);
  const [hoveredDropdown, setHoveredDropdown] = useState(null);
  const filtersRef = useRef(null);
  const closeTimeoutRef = useRef(null);
  const clickedDropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filtersRef.current && !filtersRef.current.contains(event.target)) {
        setOpenDropdown(null);
        setHoveredDropdown(null);
        clickedDropdownRef.current = null;
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Clear timeout on unmount
  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current);
      }
    };
  }, []);

  const handleCheckboxChange = (type, value) => {
    const currentValues = filters[type] || [];
    const newValues = currentValues.includes(value)
      ? currentValues.filter(v => v !== value)
      : [...currentValues, value];
    onFilterChange(type, newValues.length > 0 ? newValues : null);
  };

  const toggleDropdown = (type) => {
    if (openDropdown === type) {
      // Closing
      setOpenDropdown(null);
      clickedDropdownRef.current = null;
    } else {
      // Opening
      setOpenDropdown(type);
      clickedDropdownRef.current = type;
    }
    setHoveredDropdown(null);
  };

  const handleMouseEnter = (type) => {
    // Clear any pending close timeout
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    // Only set hover if not clicked open
    if (clickedDropdownRef.current !== type) {
      setHoveredDropdown(type);
      setOpenDropdown(type);
    }
  };

  const handleMouseLeave = (type) => {
    // Only close on mouse leave if it was opened by hover (not click)
    if (clickedDropdownRef.current !== type) {
      // Set a delay before closing
      closeTimeoutRef.current = setTimeout(() => {
        setOpenDropdown(null);
        setHoveredDropdown(null);
      }, 200); // 200ms delay
    }
  };

  const getSelectedCount = (type) => {
    return (filters[type] || []).length;
  };

  const clearFilter = (type, e) => {
    e.stopPropagation();
    onFilterChange(type, null);
  };

  const FilterDropdown = ({ type, label, options }) => {
    if (!options || options.length === 0) return null;

    const selectedCount = getSelectedCount(type);
    const isOpen = openDropdown === type || hoveredDropdown === type;
    const hasSelection = selectedCount > 0;
    const dropdownRef = useRef(null);

    return (
      <div 
        className="filter-dropdown-container" 
        ref={dropdownRef}
        onMouseEnter={() => handleMouseEnter(type)}
        onMouseLeave={() => handleMouseLeave(type)}
      >
        <button
          className={`filter-dropdown-btn ${isOpen ? 'open' : ''} ${hasSelection ? 'has-selection' : ''}`}
          onClick={() => toggleDropdown(type)}
        >
          <span className="filter-label">{label}</span>
          {hasSelection && (
            <span className="filter-count">{selectedCount}</span>
          )}
          <span className="filter-arrow">▼</span>
        </button>
        {isOpen && (
          <div 
            className="filter-dropdown-menu"
            onClick={(e) => e.stopPropagation()}
          >
            {options.map((option) => {
              const isChecked = (filters[type] || []).includes(option);
              return (
                <label key={option} className="filter-checkbox-label">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleCheckboxChange(type, option)}
                  />
                  <span className="filter-checkbox-text">{option}</span>
                </label>
              );
            })}
            {hasSelection && (
              <button
                className="filter-clear-btn"
                onClick={(e) => clearFilter(type, e)}
              >
                Clear
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="filters" ref={filtersRef}>
      <div className="filters-bar">
        <FilterDropdown
          type="category"
          label="Category"
          options={filterOptions?.categories}
        />
        <FilterDropdown
          type="asset"
          label="Asset"
          options={filterOptions?.assets}
        />
        <FilterDropdown
          type="base"
          label="Base"
          options={filterOptions?.bases}
        />
        <FilterDropdown
          type="direction"
          label="Direction"
          options={filterOptions?.directions}
        />
      </div>
    </div>
  );
}

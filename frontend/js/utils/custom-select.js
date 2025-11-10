// Инициализация

export function initCustomSelect(selectElement, options = {}) {
    if (!selectElement || selectElement.tagName !== 'SELECT') {
        console.warn('❌ initCustomSelect: передан не select элемент');
        return null;
    }

    if (selectElement.dataset.customSelectInitialized === 'true') {
        return selectElement.customSelectInstance;
    }

    const {
        searchable = false,
        onChange = null,
        placeholder = null
    } = options;

    const wrapper = document.createElement('div');
    wrapper.className = 'custom-select-wrapper';
    
    selectElement.parentNode.insertBefore(wrapper, selectElement);
    wrapper.appendChild(selectElement);

    const customSelect = document.createElement('div');
    customSelect.className = 'custom-select';
    customSelect.tabIndex = selectElement.disabled ? -1 : 0;
    customSelect.setAttribute('role', 'combobox');
    customSelect.setAttribute('aria-expanded', 'false');
    customSelect.setAttribute('aria-haspopup', 'listbox');

    const valueSpan = document.createElement('span');
    valueSpan.className = 'custom-select-value';
    const updateValue = () => {
        const selectedOption = selectElement.options[selectElement.selectedIndex];
        if (selectedOption && selectedOption.value !== '') {
            valueSpan.textContent = selectedOption.textContent;
            valueSpan.className = 'custom-select-value';
        } else {
            valueSpan.textContent = placeholder || selectElement.getAttribute('data-placeholder') || '-- Выберите --';
            valueSpan.className = 'custom-select-value custom-select-placeholder';
        }
    };
    updateValue();

    const arrow = document.createElement('i');
    arrow.className = 'custom-select-arrow fas fa-chevron-down';

    customSelect.appendChild(valueSpan);
    customSelect.appendChild(arrow);
    wrapper.appendChild(customSelect);

    const dropdown = document.createElement('div');
    dropdown.className = 'custom-select-dropdown';
    dropdown.setAttribute('role', 'listbox');

    let searchInput = null;
    if (searchable) {
        const searchWrapper = document.createElement('div');
        searchWrapper.className = 'custom-select-search';
        searchInput = document.createElement('input');
        searchInput.type = 'text';
        searchInput.className = 'custom-select-search-input';
        searchInput.setAttribute('placeholder', 'Поиск...');
        searchInput.setAttribute('aria-label', 'Поиск в списке');
        searchWrapper.appendChild(searchInput);
        dropdown.appendChild(searchWrapper);
    }

    const optionsContainer = document.createElement('div');
    optionsContainer.className = 'custom-select-options';
    dropdown.appendChild(optionsContainer);
    wrapper.appendChild(dropdown);

    const updateOptions = (filterText = '') => {
        optionsContainer.innerHTML = '';
        const fragment = document.createDocumentFragment();
        
        Array.from(selectElement.options).forEach((option, index) => {
            if (option.value === '' && !option.textContent.trim()) return;
            
            const optionText = option.textContent.toLowerCase();
            const filter = filterText.toLowerCase();
            
            if (filterText && !optionText.includes(filter)) {
                return;
            }

            const customOption = document.createElement('button');
            customOption.className = 'custom-select-option';
            customOption.type = 'button';
            customOption.setAttribute('role', 'option');
            customOption.setAttribute('data-value', option.value);
            customOption.setAttribute('data-index', index);
            
            if (option.selected) {
                customOption.classList.add('selected');
                customOption.setAttribute('aria-selected', 'true');
            } else {
                customOption.setAttribute('aria-selected', 'false');
            }

            if (option.disabled) {
                customOption.classList.add('disabled');
                customOption.disabled = true;
            }

            const textSpan = document.createElement('span');
            textSpan.textContent = option.textContent;
            customOption.appendChild(textSpan);

            if (option.selected) {
                const checkIcon = document.createElement('i');
                checkIcon.className = 'fas fa-check';
                checkIcon.style.marginLeft = '8px';
                customOption.appendChild(checkIcon);
            }

            customOption.addEventListener('click', () => {
                if (!option.disabled) {
                    selectOption(option.value, customOption);
                }
            });

            customOption.addEventListener('mouseenter', () => {
                customOption.classList.add('hover');
            });

            customOption.addEventListener('mouseleave', () => {
                customOption.classList.remove('hover');
            });

            fragment.appendChild(customOption);
        });

        optionsContainer.appendChild(fragment);
    };

    const selectOption = (value, customOptionElement = null) => {
        selectElement.value = value;
        selectElement.dispatchEvent(new Event('change', { bubbles: true }));
        
        updateValue();
        updateOptions(searchInput ? searchInput.value : '');
        closeDropdown();
        
        if (onChange && typeof onChange === 'function') {
            onChange(value, selectElement);
        }

        if (selectElement.required) {
            if (value && value !== '') {
                customSelect.classList.remove('error');
            } else {
                customSelect.classList.add('error');
            }
        }
    };

    const openDropdown = () => {
        if (selectElement.disabled) return;
        
        customSelect.classList.add('active');
        customSelect.setAttribute('aria-expanded', 'true');
        updateOptions(searchInput ? searchInput.value : '');
        dropdown.classList.add('show');
        
        if (searchInput) {
            setTimeout(() => {
                searchInput.focus();
            }, 50);
        }
    };

    const closeDropdown = () => {
        customSelect.classList.remove('active');
        customSelect.setAttribute('aria-expanded', 'false');
        dropdown.classList.remove('show');
        
        if (searchInput) {
            searchInput.value = '';
        }
    };

    customSelect.addEventListener('click', (e) => {
        e.stopPropagation();
        if (customSelect.classList.contains('active')) {
            closeDropdown();
        } else {
            openDropdown();
        }
    });

    const handleDocumentClick = (e) => {
        if (!wrapper.contains(e.target) && !dropdown.contains(e.target)) {
            closeDropdown();
        }
    };
    document.addEventListener('click', handleDocumentClick);
    selectElement._customSelectDocumentClick = handleDocumentClick;

    let hoveredIndex = -1;
    customSelect.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!customSelect.classList.contains('active')) {
                openDropdown();
            } else if (hoveredIndex >= 0) {
                const options = optionsContainer.querySelectorAll('.custom-select-option:not(.disabled)');
                if (options[hoveredIndex]) {
                    options[hoveredIndex].click();
                }
            }
        } else if (e.key === 'Escape') {
            closeDropdown();
            customSelect.focus();
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (!customSelect.classList.contains('active')) {
                openDropdown();
            } else {
                const options = Array.from(optionsContainer.querySelectorAll('.custom-select-option:not(.disabled)'));
                hoveredIndex = Math.min(hoveredIndex + 1, options.length - 1);
                options.forEach((opt, idx) => {
                    opt.classList.toggle('hover', idx === hoveredIndex);
                });
                if (options[hoveredIndex]) {
                    options[hoveredIndex].scrollIntoView({ block: 'nearest' });
                }
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (customSelect.classList.contains('active')) {
                const options = Array.from(optionsContainer.querySelectorAll('.custom-select-option:not(.disabled)'));
                hoveredIndex = Math.max(hoveredIndex - 1, 0);
                options.forEach((opt, idx) => {
                    opt.classList.toggle('hover', idx === hoveredIndex);
                });
                if (options[hoveredIndex]) {
                    options[hoveredIndex].scrollIntoView({ block: 'nearest' });
                }
            }
        }
    });

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            updateOptions(e.target.value);
            hoveredIndex = -1;
        });

        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                const options = Array.from(optionsContainer.querySelectorAll('.custom-select-option:not(.disabled)'));
                if (options.length > 0) {
                    if (e.key === 'ArrowDown') {
                        hoveredIndex = Math.min(hoveredIndex + 1, options.length - 1);
                    } else {
                        hoveredIndex = Math.max(hoveredIndex - 1, 0);
                    }
                    options.forEach((opt, idx) => {
                        opt.classList.toggle('hover', idx === hoveredIndex);
                    });
                    if (options[hoveredIndex]) {
                        options[hoveredIndex].scrollIntoView({ block: 'nearest' });
                    }
                }
            } else if (e.key === 'Enter' && hoveredIndex >= 0) {
                e.preventDefault();
                const options = optionsContainer.querySelectorAll('.custom-select-option:not(.disabled)');
                if (options[hoveredIndex]) {
                    options[hoveredIndex].click();
                }
            }
        });
    }

    const observer = new MutationObserver(() => {
        updateValue();
        updateOptions(searchInput ? searchInput.value : '');
    });

    observer.observe(selectElement, {
        attributes: true,
        childList: true,
        subtree: true
    });

    selectElement.addEventListener('change', () => {
        updateValue();
        updateOptions(searchInput ? searchInput.value : '');
    });

    selectElement.dataset.customSelectInitialized = 'true';
    
    selectElement.customSelectInstance = {
        wrapper,
        customSelect,
        dropdown,
        updateValue,
        updateOptions,
        selectOption,
        openDropdown,
        closeDropdown,
        destroy: () => {
            observer.disconnect();
            if (selectElement._customSelectDocumentClick) {
                document.removeEventListener('click', selectElement._customSelectDocumentClick);
            }
            closeDropdown();
            setTimeout(() => {
                if (wrapper && wrapper.parentNode) {
                    wrapper.remove();
                }
            }, 300);
        }
    };

    if (selectElement.required) {
        const validate = () => {
            if (!selectElement.value || selectElement.value === '') {
                customSelect.classList.add('error');
            } else {
                customSelect.classList.remove('error');
            }
        };

        selectElement.addEventListener('change', validate);
        selectElement.addEventListener('invalid', () => {
            customSelect.classList.add('error');
        });
    }

    return selectElement.customSelectInstance;
}

// Массовая инициализация

export function initAllCustomSelects(container, options = {}) {
    const containerElement = typeof container === 'string' 
        ? document.querySelector(container) 
        : container;
    
    if (!containerElement) {
        console.warn('❌ initAllCustomSelects: контейнер не найден');
        return [];
    }

    const selects = containerElement.querySelectorAll('select:not([data-custom-select-initialized="true"])');
    const instances = [];

    selects.forEach(select => {
        const instance = initCustomSelect(select, options);
        if (instance) {
            instances.push(instance);
        }
    });

    return instances;
}


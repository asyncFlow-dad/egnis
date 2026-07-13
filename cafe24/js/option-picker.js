(function () {
  'use strict';

  var DEFAULT_SELECTORS = {
    mount: '#custom-option-picker',
    nativeArea: '#product_option_area, .prdOption, .xans-product-option',
    nativeOptionRoot: '.ec-product-button, [module="product_option"] td, .productOption',
    nativeOptionItem: 'li, a, button, label, span',
    nativeSelectedList: '#totalProducts, #option_box .option_products, .option_products',
    nativeRemoveButton:
      '.delete, .del, .option_del, .btnDelete, [class*="delete"], [class*="del"], a[href*="#none"]',
  };

  function getConfig() {
    return window.OPTION_PICKER_CONFIG || { ui: {}, packs: [], flavors: [] };
  }

  function queryFirst(selectorList, context) {
    var root = context || document;
    var selectors = String(selectorList).split(',').map(function (item) {
      return item.trim();
    });

    for (var i = 0; i < selectors.length; i++) {
      var found = root.querySelector(selectors[i]);
      if (found) return found;
    }

    return null;
  }

  function queryAll(selectorList, context) {
    var root = context || document;
    var selectors = String(selectorList).split(',').map(function (item) {
      return item.trim();
    });
    var merged = [];

    selectors.forEach(function (selector) {
      root.querySelectorAll(selector).forEach(function (node) {
        if (merged.indexOf(node) === -1) merged.push(node);
      });
    });

    return merged;
  }

  function normalizeText(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  // 선택상품 행의 수량 input (카페24 기본/모킹 스킨 공통 후보)
  var QTY_INPUT_SELECTOR =
    'input[name^="quantity"], input[id^="quantity"], input.quantity_opt, input.native-qty, input[type="number"]';

  function formatKrw(value) {
    return Number(value || 0).toLocaleString('ko-KR') + '원';
  }

  function readRowQuantity(row) {
    var input = row.querySelector(QTY_INPUT_SELECTOR);
    var qty = input ? parseInt(input.value, 10) : 1;
    return qty > 0 ? qty : 1;
  }

  function buildPackMap(packs) {
    var map = {};
    packs.forEach(function (pack) {
      map[String(pack.packSize)] = pack;
    });
    return map;
  }

  function buildFlavorMap(flavors) {
    var map = {};
    flavors.forEach(function (flavor) {
      map[flavor.id] = flavor;
    });
    return map;
  }

  function getPackVariants(pack) {
    if (pack.variants && pack.variants.length) return pack.variants.slice();
    return [pack.label];
  }

  function matchesOptionValue(node, optionValue) {
    var text = normalizeText(node.textContent);
    var title = normalizeText(node.getAttribute && node.getAttribute('title'));
    var optionAttr =
      node.getAttribute &&
      (node.getAttribute('option_value') || node.getAttribute('data-option-value'));

    return optionAttr === optionValue || title === optionValue || text === optionValue;
  }

  // 앞뒤가 단어 문자가 아닐 때만 매칭 인정 — "10개입"이 "110개입" 등
  // 다른 옵션값 일부에 걸리는 오탐을 막는다.
  function textHasOptionValue(text, optionValue) {
    var boundary = /[0-9A-Za-z가-힣_]/;
    var idx = text.indexOf(optionValue);

    while (idx !== -1) {
      var prevChar = idx > 0 ? text.charAt(idx - 1) : '';
      var nextChar = text.charAt(idx + optionValue.length);
      if (!boundary.test(prevChar) && !boundary.test(nextChar)) return true;
      idx = text.indexOf(optionValue, idx + 1);
    }

    return false;
  }

  function rowContainsOptionValue(row, optionValue) {
    // 1순위: 옵션값 속성 정확 일치 (속성이 있는 스킨에서는 속성만 신뢰)
    var nodes = row.querySelectorAll('[option_value], [data-option-value]');
    for (var i = 0; i < nodes.length; i++) {
      var attr =
        nodes[i].getAttribute('option_value') || nodes[i].getAttribute('data-option-value');
      if (attr === optionValue) return true;
    }
    if (nodes.length) return false;

    // 2순위(fallback): 셀 단위 텍스트 매칭. 행 전체 textContent는 셀 텍스트가
    // 구분자 없이 붙어("30개입_170,500원") 경계 검사가 깨지므로 요소별로 본다.
    var cells = row.querySelectorAll('td, th, li, span, a, strong, em, p, div');
    for (var j = 0; j < cells.length; j++) {
      if (textHasOptionValue(normalizeText(cells[j].textContent), optionValue)) return true;
    }

    return textHasOptionValue(normalizeText(row.textContent), optionValue);
  }

  function sumQuantities(quantities, unit) {
    return Object.keys(quantities).reduce(function (sum, id) {
      return sum + quantities[id] * unit;
    }, 0);
  }

  function getPackRowHtml(pack) {
    return (
      '<h3 class="option-picker__label">' +
      pack.label +
      '</h3>' +
      '<div class="option-picker__pricing">' +
      '<p class="option-picker__price-line">' +
      '<strong>' +
      pack.priceLabel +
      '</strong>' +
      (pack.discountRate
        ? ' <span class="option-picker__discount">(' + pack.discountRate + '% 할인)</span>'
        : '') +
      (pack.highlightText
        ? ' <em class="option-picker__highlight">' + pack.highlightText + '</em>'
        : '') +
      (pack.highlightBadge
        ? ' <span class="option-picker__badge">' + pack.highlightBadge + '</span>'
        : '') +
      '</p>' +
      (pack.unitLabel ? '<p class="option-picker__unit">' + pack.unitLabel + '</p>' : '') +
      '</div>'
    );
  }

  function getFlavorItemHtml(flavor, qty) {
    var disabled = flavor.soldOut ? ' disabled' : '';
    return (
      '<span class="option-picker__flavor-thumb">' +
      (flavor.image ? '<img src="' + flavor.image + '" alt="" />' : '') +
      (flavor.soldOut ? '<i>품절</i>' : '') +
      '</span>' +
      '<div class="option-picker__flavor-info">' +
      (flavor.tag ? '<span class="option-picker__flavor-tag">' + flavor.tag + '</span>' : '') +
      '<strong>' +
      flavor.name +
      '</strong>' +
      '<span>' +
      flavor.kcal +
      'kcal, 단백질 ' +
      flavor.protein +
      'g</span>' +
      '</div>' +
      '<span class="option-picker__qty">' +
      '<button type="button" class="option-picker__qty-minus" aria-label="' +
      flavor.name +
      ' 수량 감소"' +
      disabled +
      '>−</button>' +
      '<span>' +
      qty +
      '</span>' +
      '<button type="button" class="option-picker__qty-plus" aria-label="' +
      flavor.name +
      ' 수량 증가"' +
      disabled +
      '>+</button>' +
      '</span>'
    );
  }

  function getCompositionHtml(pack, breakdownText, orderQty, priceText) {
    return (
      '<div class="option-picker__selected-info">' +
      '<strong>' +
      pack.label +
      '</strong>' +
      '<span>' +
      breakdownText +
      '</span>' +
      '<span class="option-picker__qty">' +
      '<button type="button" class="option-picker__order-minus" aria-label="' +
      pack.label +
      ' 수량 감소">-</button>' +
      '<span>' +
      orderQty +
      '</span>' +
      '<button type="button" class="option-picker__order-plus" aria-label="' +
      pack.label +
      ' 수량 증가">+</button>' +
      '</span>' +
      '</div>' +
      '<strong class="option-picker__selected-price">' +
      priceText +
      '</strong>' +
      '<button type="button" class="option-picker__remove" aria-label="' +
      pack.label +
      ' 삭제">삭제</button>'
    );
  }

  function OptionPicker(root, userOptions) {
    this.root = root;
    this.config = getConfig();
    this.packs = this.config.packs || [];
    this.flavors = this.config.flavors || [];
    this.flavorUnit = this.config.flavorUnit || 10;
    this.packMap = buildPackMap(this.packs);
    this.flavorMap = buildFlavorMap(this.flavors);
    this.selectors = Object.assign({}, DEFAULT_SELECTORS, (userOptions && userOptions.selectors) || {});

    this.draftPackSize = null;
    this.draftQuantities = {};
    this.compositions = [];
    // 선택완료 후 카페24가 선택상품 행을 만들 때까지 보관하는 맛 구성
    this.pendingQuantities = {};
    this.collapsed = false;

    this.isSyncing = false;
    this.nativeAdapter = this.createNativeAdapter();
    this.render();
    this.bindNativeSync();
    this.syncFromNative(true);
  }

  OptionPicker.prototype.createNativeAdapter = function () {
    var self = this;

    function getNativeArea() {
      return queryFirst(self.selectors.nativeArea);
    }

    function getSelectedList() {
      var selectedList = queryFirst(self.selectors.nativeSelectedList);
      var totalProducts = selectedList && selectedList.closest('#totalProducts');
      return totalProducts || selectedList;
    }

    function findNativeControl(optionValue) {
      var nativeArea = getNativeArea();
      if (!nativeArea) return null;

      var roots = queryAll(self.selectors.nativeOptionRoot, nativeArea);
      if (!roots.length) roots = [nativeArea];

      for (var r = 0; r < roots.length; r++) {
        var candidates = roots[r].querySelectorAll(self.selectors.nativeOptionItem);
        for (var i = 0; i < candidates.length; i++) {
          var node = candidates[i];
          if (!matchesOptionValue(node, optionValue)) continue;

          return node.matches('a, button, label')
            ? node
            : node.querySelector('a, button, label') || node.closest('a, button, label') || node;
        }
      }

      return null;
    }

    function getSelectedRows() {
      var selectedList = getSelectedList();
      if (!selectedList) return [];
      var rows = Array.prototype.slice.call(
        selectedList.querySelectorAll('tr, li, .option_product, .product')
      );
      return rows.filter(function (row) {
        return !rows.some(function (parent) {
          return parent !== row && parent.contains(row);
        });
      });
    }

    return {
      select: function (optionValue) {
        var control = findNativeControl(optionValue);
        if (!control) {
          console.warn('[option-picker] native control not found:', optionValue);
          return false;
        }

        control.click();
        return true;
      },
      deselect: function (optionValue) {
        var selectedList = getSelectedList();
        if (!selectedList) return false;

        var rows = selectedList.querySelectorAll('tr, li, .option_product, .product');
        for (var i = rows.length - 1; i >= 0; i--) {
          var row = rows[i];
          if (!rowContainsOptionValue(row, optionValue)) continue;

          var removeSelectors = String(self.selectors.nativeRemoveButton).split(',');
          for (var j = 0; j < removeSelectors.length; j++) {
            var removeBtn = row.querySelector(removeSelectors[j].trim());
            if (removeBtn) {
              removeBtn.click();
              return true;
            }
          }

          // Fallback: skins that don't expose a matching class still render a
          // "삭제" link/button inside the row — match by visible text instead.
          var clickable = row.querySelectorAll('a, button');
          for (var k = 0; k < clickable.length; k++) {
            if (normalizeText(clickable[k].textContent).indexOf('삭제') !== -1) {
              clickable[k].click();
              return true;
            }
          }
        }

        return false;
      },
      setQuantity: function (optionValue, qty) {
        var rows = getSelectedRows();

        for (var i = 0; i < rows.length; i++) {
          if (!rowContainsOptionValue(rows[i], optionValue)) continue;

          var input = rows[i].querySelector(QTY_INPUT_SELECTOR);
          if (!input) return false;

          input.value = qty;
          // 카페24 기본 스크립트가 change 핸들러로 금액을 재계산하도록 위임
          input.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }

        return false;
      },
      readSelections: function () {
        var selections = [];
        var rows = getSelectedRows();

        self.packs.forEach(function (pack) {
          getPackVariants(pack).forEach(function (variantValue) {
            for (var i = 0; i < rows.length; i++) {
              if (!rowContainsOptionValue(rows[i], variantValue)) continue;
              selections.push({
                packSize: pack.packSize,
                variantValue: variantValue,
                orderQty: readRowQuantity(rows[i]),
              });
            }
          });
        });

        return selections;
      },
    };
  };

  OptionPicker.prototype.getUsedVariantValues = function () {
    var used = {};

    this.compositions.forEach(function (composition) {
      if (composition.variantValue) used[composition.variantValue] = true;
    });

    this.nativeAdapter.readSelections().forEach(function (selection) {
      if (selection.variantValue) used[selection.variantValue] = true;
    });

    return used;
  };

  OptionPicker.prototype.getNextAvailableVariant = function (pack) {
    var variants = getPackVariants(pack);
    var used = this.getUsedVariantValues();

    for (var i = 0; i < variants.length; i++) {
      if (!used[variants[i]]) return variants[i];
    }

    return null;
  };

  OptionPicker.prototype.isPackDisabled = function (pack) {
    return !this.getNextAvailableVariant(pack);
  };

  OptionPicker.prototype.selectPack = function (packSize) {
    var pack = this.packMap[String(packSize)];
    if (!pack || this.isPackDisabled(pack)) return;

    if (this.draftPackSize === packSize) {
      this.cancelDraft();
      return;
    }
    this.draftPackSize = packSize;
    this.draftQuantities = {};
    this.render();
  };

  OptionPicker.prototype.cancelDraft = function () {
    this.draftPackSize = null;
    this.draftQuantities = {};
    this.render();
  };

  OptionPicker.prototype.getDraftTotal = function () {
    return sumQuantities(this.draftQuantities, this.flavorUnit);
  };

  OptionPicker.prototype.changeDraftQty = function (flavorId, delta) {
    var pack = this.packMap[String(this.draftPackSize)];
    if (!pack) return;

    var current = this.draftQuantities[flavorId] || 0;
    var next = current + delta;
    if (next < 0) return;

    var totalWithoutThis = this.getDraftTotal() - current * this.flavorUnit;
    if (totalWithoutThis + next * this.flavorUnit > pack.packSize) return;

    if (next === 0) delete this.draftQuantities[flavorId];
    else this.draftQuantities[flavorId] = next;

    this.render();
  };

  OptionPicker.prototype.canCompleteDraft = function () {
    var pack = this.packMap[String(this.draftPackSize)];
    if (!pack) return false;
    return this.getDraftTotal() === pack.packSize;
  };

  OptionPicker.prototype.completeDraft = function () {
    if (!this.canCompleteDraft()) return;
    var pack = this.packMap[String(this.draftPackSize)];
    var variantValue = this.getNextAvailableVariant(pack);
    if (!variantValue) return;

    var hasNativeArea = !!queryFirst(this.selectors.nativeArea);
    var synced = this.nativeAdapter.select(variantValue);

    if (hasNativeArea) {
      if (!synced) return;

      // composition을 낙관적으로 추가하지 않는다. 카페24가 선택상품 행을
      // 실제로 만들면 MutationObserver → syncFromNative가 추가한다
      // (비동기 재고 검증 실패 시 유령 항목 방지). 맛 구성만 보관해 뒀다가
      // 행이 생길 때 붙인다.
      this.pendingQuantities[variantValue] = Object.assign({}, this.draftQuantities);
      this.draftPackSize = null;
      this.draftQuantities = {};
      this.render();
      this.syncFromNative(false); // 행을 동기 생성하는 스킨이면 즉시 반영
      return;
    }

    // native 옵션 영역이 없는 환경(단독 프리뷰) fallback
    this.compositions.push({
      packSize: pack.packSize,
      variantValue: variantValue,
      orderQty: 1,
      quantities: Object.assign({}, this.draftQuantities),
    });

    this.draftPackSize = null;
    this.draftQuantities = {};
    this.render();
  };

  OptionPicker.prototype.removeComposition = function (index) {
    var composition = this.compositions[index];
    if (!composition) return;

    this.isSyncing = true;
    var removed = composition.variantValue ? this.nativeAdapter.deselect(composition.variantValue) : true;
    this.isSyncing = false;

    if (!removed) {
      console.warn('[option-picker] failed to remove native selection:', composition.variantValue);
      this.syncFromNative(true);
      return;
    }

    this.compositions.splice(index, 1);
    this.render();
    this.syncFromNative(true);
  };

  OptionPicker.prototype.changeCompositionQty = function (index, delta) {
    var composition = this.compositions[index];
    if (!composition) return;

    var next = (composition.orderQty || 1) + delta;
    if (next < 1) return;

    this.isSyncing = true;
    var synced = composition.variantValue
      ? this.nativeAdapter.setQuantity(composition.variantValue, next)
      : false;
    this.isSyncing = false;

    if (!synced && queryFirst(this.selectors.nativeArea)) {
      console.warn('[option-picker] native quantity input not found:', composition.variantValue);
      return;
    }

    composition.orderQty = next;
    this.render();
  };

  OptionPicker.prototype.syncFromNative = function (force) {
    if (this.isSyncing) return;

    function signatureOf(item) {
      return (item.variantValue || String(item.packSize)) + 'x' + (item.orderQty || 1);
    }

    var nativeSelections = this.nativeAdapter.readSelections();
    var nextSignature = nativeSelections.map(signatureOf).join('|');
    var currentSignature = this.compositions.map(signatureOf).join('|');

    if (!force && nextSignature === currentSignature) return;

    var self = this;
    var previousByVariant = {};
    this.compositions.forEach(function (composition) {
      if (composition.variantValue) {
        previousByVariant[composition.variantValue] = composition;
      }
    });

    this.compositions = nativeSelections.map(function (selection) {
      var previous = previousByVariant[selection.variantValue];
      var pending = self.pendingQuantities[selection.variantValue];
      if (pending) delete self.pendingQuantities[selection.variantValue];

      return {
        packSize: selection.packSize,
        variantValue: selection.variantValue,
        orderQty: selection.orderQty || 1,
        quantities: previous
          ? Object.assign({}, previous.quantities)
          : pending || {},
      };
    });

    this.render();
  };

  OptionPicker.prototype.bindNativeSync = function () {
    var self = this;

    var timer = null;
    function scheduleSync() {
      if (self.isSyncing) return;
      clearTimeout(timer);
      timer = setTimeout(function () {
        self.syncFromNative(false);
      }, 60);
    }

    // 수량 input은 .value 변경이 DOM mutation을 만들지 않으므로 change로 감지.
    // 카페24가 행을 통째로 재렌더해도 유지되도록 문서 레벨에 위임한다.
    document.addEventListener('change', function (event) {
      var target = event.target;
      if (target && target.matches && target.matches(QTY_INPUT_SELECTOR)) scheduleSync();
    });

    if (typeof MutationObserver === 'undefined') return;

    var nativeArea = queryFirst(this.selectors.nativeArea);
    var selectedList = queryFirst(this.selectors.nativeSelectedList);

    // 노드 자신이 아니라 부모를 관찰한다 — 카페24가 옵션 영역/선택상품
    // 목록을 통째로 갈아끼워도 observer가 살아남는다.
    var targets = [];
    [nativeArea, selectedList].forEach(function (node) {
      var target = node && node.parentNode ? node.parentNode : null;
      if (target && targets.indexOf(target) === -1) targets.push(target);
    });
    if (!targets.length && document.body) targets.push(document.body);

    var observer = new MutationObserver(scheduleSync);
    targets.forEach(function (target) {
      observer.observe(target, {
        childList: true,
        subtree: true,
        attributes: true,
        characterData: true,
      });
    });
  };

  OptionPicker.prototype.renderPackRow = function (pack) {
    var isActive = this.draftPackSize === pack.packSize;
    var isDisabled = this.isPackDisabled(pack);
    var card = document.createElement('div');
    card.className =
      'option-picker__card' +
      (isActive ? ' is-active' : '') +
      (isDisabled ? ' is-disabled' : '');
    card.setAttribute('role', 'radio');
    card.setAttribute('aria-checked', isActive ? 'true' : 'false');
    card.setAttribute('aria-disabled', isDisabled ? 'true' : 'false');
    card.setAttribute('tabindex', isDisabled ? '-1' : '0');
    card.setAttribute(
      'aria-label',
      pack.label + ' ' + pack.priceLabel + (isDisabled ? ' (추가 선택 불가)' : '')
    );
    card.innerHTML = getPackRowHtml(pack);

    if (!isDisabled) {
      var self = this;
      card.addEventListener('click', function () {
        self.selectPack(pack.packSize);
      });
      card.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        self.selectPack(pack.packSize);
      });
    }

    return card;
  };

  OptionPicker.prototype.renderFlavorSection = function () {
    var pack = this.packMap[String(this.draftPackSize)];
    if (!pack) return null;

    var self = this;
    var total = this.getDraftTotal();
    var remaining = pack.packSize - total;
    var canComplete = this.canCompleteDraft();

    var section = document.createElement('section');
    section.className = 'option-picker__flavors';

    var header = document.createElement('header');
    header.className = 'option-picker__flavors-header';
    header.innerHTML =
      '<h3>' + pack.label + ' 맛 선택</h3>' +
      '<button type="button" class="option-picker__flavors-close" aria-label="맛 선택 닫기">×</button>';
    header.querySelector('.option-picker__flavors-close').addEventListener('click', function () {
      self.cancelDraft();
    });
    section.appendChild(header);

    var list = document.createElement('ul');
    list.className = 'option-picker__flavor-list';

    this.flavors.forEach(function (flavor) {
      var qty = self.draftQuantities[flavor.id] || 0;
      var item = document.createElement('li');
      item.className = 'option-picker__flavor-item' + (flavor.soldOut ? ' is-soldout' : '');
      item.innerHTML = getFlavorItemHtml(flavor, qty);

      if (!flavor.soldOut) {
        item.querySelector('.option-picker__qty-minus').addEventListener('click', function () {
          self.changeDraftQty(flavor.id, -1);
        });
        item.querySelector('.option-picker__qty-plus').addEventListener('click', function () {
          self.changeDraftQty(flavor.id, 1);
        });
      }

      list.appendChild(item);
    });

    section.appendChild(list);

    var footer = document.createElement('footer');
    footer.className = 'option-picker__flavors-footer';
    footer.innerHTML =
      '<div class="option-picker__flavors-total-row">' +
      '<span>총 수량</span>' +
      '<span class="option-picker__flavors-total' +
      (canComplete ? ' is-complete' : '') +
      '">(' +
      total +
      '/' +
      pack.packSize +
      '개)</span>' +
      (canComplete
        ? ''
        : '<span class="option-picker__total-tip" role="status">현재 ' +
          total +
          '개 선택됨 · 옵션을 <em>' +
          remaining +
          '개 더 선택</em>해 주세요</span>') +
      '</div>' +
      '<button type="button" class="option-picker__complete"' +
      (canComplete ? '' : ' disabled') +
      '>' +
      (this.config.ui.completeButtonLabel || '선택완료') +
      '</button>';

    footer.querySelector('.option-picker__complete').addEventListener('click', function () {
      self.completeDraft();
    });

    section.appendChild(footer);
    return section;
  };

  OptionPicker.prototype.renderCompositionList = function () {
    var ui = this.config.ui || {};
    var section = document.createElement('section');
    section.className =
      'option-picker__selected' + (this.compositions.length ? '' : ' is-empty');

    var title = document.createElement('h3');
    title.className = 'option-picker__selected-title';
    title.textContent = ui.selectedListTitle || '선택한 구성';
    section.appendChild(title);

    if (!this.compositions.length) {
      var empty = document.createElement('p');
      empty.className = 'option-picker__selected-empty';
      empty.textContent = ui.emptySelectionText || '아직 선택한 구성이 없습니다';
      section.appendChild(empty);
      return section;
    }

    var list = document.createElement('ul');
    list.className = 'option-picker__selected-list';

    var self = this;
    this.compositions.forEach(function (composition, index) {
      var pack = self.packMap[String(composition.packSize)];
      if (!pack) return;

      var breakdownText = Object.keys(composition.quantities)
        .map(function (flavorId) {
          var flavor = self.flavorMap[flavorId];
          var qty = composition.quantities[flavorId];
          return (flavor ? flavor.name : flavorId) + ' x' + qty;
        })
        .join(', ') || '구성 정보 없음';

      var orderQty = composition.orderQty || 1;
      var priceText =
        orderQty > 1 ? formatKrw(self.getPackPrice(pack) * orderQty) : pack.priceLabel;

      var item = document.createElement('li');
      item.className = 'option-picker__selected-item';
      item.innerHTML = getCompositionHtml(pack, breakdownText, orderQty, priceText);

      item.querySelector('.option-picker__order-minus').addEventListener('click', function () {
        self.changeCompositionQty(index, -1);
      });
      item.querySelector('.option-picker__order-plus').addEventListener('click', function () {
        self.changeCompositionQty(index, 1);
      });
      item.querySelector('.option-picker__remove').addEventListener('click', function () {
        self.removeComposition(index);
      });

      list.appendChild(item);
    });

    section.appendChild(list);
    return section;
  };

  OptionPicker.prototype.getPackPrice = function (pack) {
    var product = this.config.product || {};
    var basePrice = product.basePrice || 0;
    return basePrice + ((pack && pack.additionalPrice) || 0);
  };

  OptionPicker.prototype.getDraftPrice = function () {
    if (!this.draftPackSize) return 0;

    var pack = this.packMap[String(this.draftPackSize)];
    if (!pack) return 0;

    var draftTotal = this.getDraftTotal();
    if (!draftTotal) return 0;

    return Math.round(this.getPackPrice(pack) * (draftTotal / pack.packSize));
  };

  OptionPicker.prototype.getCartTotalPrice = function () {
    var self = this;

    return this.compositions.reduce(function (sum, composition) {
      var pack = self.packMap[String(composition.packSize)];
      if (!pack) return sum;
      return sum + self.getPackPrice(pack) * (composition.orderQty || 1);
    }, 0);
  };

  OptionPicker.prototype.getDisplayTotalPrice = function () {
    return this.getCartTotalPrice() + this.getDraftPrice();
  };

  OptionPicker.prototype.getTotalPrice = function () {
    return this.getCartTotalPrice();
  };

  OptionPicker.prototype.emitChange = function () {
    this.root.dispatchEvent(
      new CustomEvent('option-picker:change', {
        bubbles: true,
        detail: {
          selections: this.compositions.slice(),
          cartTotalPrice: this.getCartTotalPrice(),
          displayTotalPrice: this.getDisplayTotalPrice(),
        },
      })
    );
  };

  OptionPicker.prototype.toggleCollapse = function () {
    this.collapsed = !this.collapsed;
    this.animateCollapse();
  };

  OptionPicker.prototype.animateCollapse = function (instant) {
    var body = this.root.querySelector('.option-picker__body');
    var chevron = this.root.querySelector('.option-picker__chevron');
    if (!body) return;

    var duration = instant ? 0 : 0.3;

    if (typeof gsap === 'undefined') {
      body.style.overflow = 'hidden';
      body.style.height = this.collapsed ? '0px' : 'auto';
      if (chevron) chevron.style.transform = this.collapsed ? 'rotate(45deg)' : 'rotate(225deg)';
      return;
    }

    if (chevron) {
      gsap.to(chevron, { rotate: this.collapsed ? 45 : 225, duration: duration, ease: 'power2.out' });
    }

    if (this.collapsed) {
      gsap.to(body, { height: 0, duration: duration, ease: 'power2.in', overwrite: true });
    } else {
      gsap.set(body, { height: 'auto' });
      var targetHeight = body.offsetHeight;
      gsap.fromTo(
        body,
        { height: 0 },
        { height: targetHeight, duration: duration, ease: 'power2.out', overwrite: true, onComplete: function () {
            gsap.set(body, { height: 'auto' });
          } }
      );
    }
  };

  OptionPicker.prototype.render = function () {
    var ui = this.config.ui || {};
    this.root.innerHTML = '';
    this.root.classList.add('option-picker');

    var self = this;
    var header = document.createElement('header');
    header.className = 'option-picker__header';
    header.setAttribute('role', 'button');
    header.setAttribute('tabindex', '0');
    header.setAttribute('aria-expanded', this.collapsed ? 'false' : 'true');
    header.innerHTML =
      '<h2 class="option-picker__title">' +
      (ui.title || '골라담기') +
      '</h2>' +
      '<p class="option-picker__subtitle">' +
      (ui.subtitle || '') +
      '</p>' +
      '<span class="option-picker__chevron" aria-hidden="true"></span>';
    header.addEventListener('click', function () {
      self.toggleCollapse();
    });
    header.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      self.toggleCollapse();
    });
    this.root.appendChild(header);

    var body = document.createElement('div');
    body.className = 'option-picker__body';

    var grid = document.createElement('div');
    grid.className = 'option-picker__grid';
    grid.setAttribute('role', 'radiogroup');

    this.packs.forEach(function (pack) {
      grid.appendChild(self.renderPackRow(pack));
    });
    body.appendChild(grid);

    var flavorSection = this.renderFlavorSection();
    if (flavorSection) body.appendChild(flavorSection);

    this.root.appendChild(body);
    this.animateCollapse(true);

    this.root.appendChild(this.renderCompositionList());
    this.emitChange();
  };

  // 기본 옵션 UI는 숨기되 DOM은 유지한다.
  // #totalProducts도 커스텀 선택 목록과 중복되므로 표시만 숨긴다.
  function hideNativeOptionArea(selectors) {
    var nativeArea = queryFirst(selectors.nativeArea);
    if (!nativeArea) return;

    var optionRow = nativeArea.querySelector('[module="product_option"]');
    if (optionRow) optionRow.classList.add('option-picker-native-hidden');

    var textButtons = nativeArea.querySelectorAll('.ec-product-button, .xans-product-option');
    textButtons.forEach(function (node) {
      node.classList.add('option-picker-native-hidden');
    });

    var totalProducts = document.querySelector('#totalProducts');
    if (totalProducts) totalProducts.classList.add('option-picker-native-hidden');
  }

  function init(userOptions) {
    var options = userOptions || {};
    var selectors = Object.assign({}, DEFAULT_SELECTORS, options.selectors || {});
    var mount = document.querySelector(selectors.mount);

    if (!mount) {
      console.warn('[option-picker] mount element not found:', selectors.mount);
      return null;
    }

    hideNativeOptionArea(selectors);
    return new OptionPicker(mount, options);
  }

  window.OptionPicker = {
    init: init,
  };
})();

/**
 * 상품상세 공통 부트스트랩 (네이티브 옵션 모킹 + OptionPicker 초기화)
 */
(function () {
  'use strict';

  function formatPrice(value) {
    return Number(value || 0).toLocaleString('ko-KR') + '원';
  }

  function getConfig() {
    return window.OPTION_PICKER_CONFIG || { packs: [], product: {} };
  }

  function setText(id, value) {
    var node = document.getElementById(id);
    if (node && value) node.textContent = value;
  }

  function emitTotalChange(cartTotalPrice, selectionCount, displayTotalPrice) {
    document.dispatchEvent(
      new CustomEvent('detail:total-change', {
        detail: {
          cartTotalPrice: cartTotalPrice,
          displayTotalPrice: displayTotalPrice != null ? displayTotalPrice : cartTotalPrice,
          selectionCount: selectionCount,
          totalPrice: cartTotalPrice,
        },
      })
    );
  }

  function getPackByLabel(config, value) {
    for (var i = 0; i < config.packs.length; i++) {
      if (config.packs[i].label === value) return config.packs[i];
    }
    return null;
  }

  function getPackVariants(pack) {
    if (pack.variants && pack.variants.length) return pack.variants.slice();
    return [pack.label];
  }

  function getPackByVariant(config, variantValue) {
    for (var i = 0; i < config.packs.length; i++) {
      var pack = config.packs[i];
      var variants = getPackVariants(pack);
      if (variants.indexOf(variantValue) !== -1) return pack;
    }
    return getPackByLabel(config, variantValue);
  }

  function calcTotal(config, nativeSelections, pickerInstance) {
    if (pickerInstance && typeof pickerInstance.getTotalPrice === 'function') {
      return pickerInstance.getTotalPrice();
    }

    var base = (config.product && config.product.basePrice) || 0;

    return nativeSelections.reduce(function (sum, value) {
      var pack = getPackByVariant(config, value);
      if (!pack) return sum;
      return sum + base + (pack.additionalPrice || 0);
    }, 0);
  }

  function createNativeMock(options) {
    var config = getConfig();
    var product = config.product || {};
    var buttonWrap = document.getElementById('native-option-buttons');
    var selectedBody = document.getElementById('native-selected-body');
    var nativeSelections = [];
    var nativeQtys = [];
    var totalTargets = options.totalTargets || [];

    function updateTotals(pickerInstance) {
      var total = calcTotal(config, nativeSelections, pickerInstance);
      var totalText = formatPrice(total);
      totalTargets.forEach(function (node) {
        if (node) node.textContent = totalText;
      });
      emitTotalChange(total, nativeSelections.length, total);
    }

    function renderNativeButtons() {
      if (!buttonWrap) return;
      buttonWrap.innerHTML = '';
      config.packs.forEach(function (pack) {
        getPackVariants(pack).forEach(function (variantValue) {
          var li = document.createElement('li');
          var anchor = document.createElement('a');
          anchor.href = '#none';
          anchor.textContent = variantValue;
          anchor.setAttribute('option_value', variantValue);

          if (nativeSelections.indexOf(variantValue) !== -1) {
            anchor.classList.add('is-selected');
          }

          anchor.addEventListener('click', function (event) {
            event.preventDefault();
            if (nativeSelections.indexOf(variantValue) !== -1) return;
            nativeSelections.push(variantValue);
            nativeQtys.push(1);
            renderNativeState();
          });

          li.appendChild(anchor);
          buttonWrap.appendChild(li);
        });
      });
    }

    function renderNativeState() {
      renderNativeButtons();
      if (selectedBody) selectedBody.innerHTML = '';

      nativeSelections.forEach(function (value, index) {
        var pack = getPackByVariant(config, value);
        if (!selectedBody) return;
        var row = document.createElement('tr');
        row.innerHTML =
          '<td>' +
          value +
          '</td><td><input type="text" name="quantity_' +
          index +
          '" class="native-qty" value="' +
          (nativeQtys[index] || 1) +
          '" size="2" aria-label="' +
          value +
          ' 수량" /></td><td>' +
          (pack ? pack.priceLabel : '-') +
          '</td><td><button type="button" class="native-delete delete">삭제</button></td>';

        row.querySelector('.native-qty').addEventListener('change', function (event) {
          var qty = parseInt(event.target.value, 10);
          nativeQtys[index] = qty > 0 ? qty : 1;
          event.target.value = nativeQtys[index];
          updateTotals(window.__optionPickerInstance);
        });

        row.querySelector('.native-delete').addEventListener('click', function () {
          nativeSelections.splice(index, 1);
          nativeQtys.splice(index, 1);
          renderNativeState();
        });

        selectedBody.appendChild(row);
      });

      updateTotals(window.__optionPickerInstance);
    }

    applyProductBasics(product);
    renderNativeState();

    return {
      getSelections: function () {
        return nativeSelections.slice();
      },
      clearSelections: function () {
        nativeSelections = [];
        nativeQtys = [];
        renderNativeState();
      },
      addSelection: function (value) {
        nativeSelections.push(value);
        nativeQtys.push(1);
        renderNativeState();
      },
      updateTotals: function () {
        updateTotals(window.__optionPickerInstance);
      },
    };
  }

  function applyProductBasics(product) {
    if (product.name) {
      setText('product-title', product.name);
      document.title = product.name;
    }

    if (product.discountRate) setText('product-discount', product.discountRate + '%');
    if (product.basePrice) setText('product-price', formatPrice(product.basePrice));
    if (product.originalPrice) setText('product-original', formatPrice(product.originalPrice));
  }

  function applyProductMeta() {
    var product = getConfig().product || {};

    if (product.subtitle) setText('product-subtitle', product.subtitle);
    if (product.unitPrice) {
      setText('product-unit-price', '(개당 ' + Number(product.unitPrice).toLocaleString('ko-KR') + '원)');
    }
    if (product.reviewScore && product.reviewCount) {
      var review = document.getElementById('product-review');
      if (review) {
        review.innerHTML =
          '⭐ <b>' +
          product.reviewScore +
          '</b> · <u>리뷰 ' +
          Number(product.reviewCount).toLocaleString('ko-KR') +
          '</u>';
      }
    }
  }

  function initOptionPicker(userOptions) {
    window.__optionPickerInstance = window.OptionPicker.init(userOptions || {});

    document.addEventListener('option-picker:change', function (event) {
      if (!event.detail || typeof event.detail.cartTotalPrice !== 'number') return;
      emitTotalChange(
        event.detail.cartTotalPrice,
        (event.detail.selections || []).length,
        event.detail.displayTotalPrice
      );
    });

    // 초기 렌더의 change 이벤트는 listener 등록 전에 발행돼 유실 → 1회 재발행
    if (window.__optionPickerInstance) window.__optionPickerInstance.emitChange();

    return window.__optionPickerInstance;
  }

  function initSmartHeader(selector, options) {
    var header = document.querySelector(selector);
    if (!header || !window.gsap) return;

    var settings = options || {};
    var revealDistance = settings.revealDistance || 12;
    var topBoundary = settings.topBoundary || 80;
    var lastScrollY = window.pageYOffset;
    var upwardDistance = 0;

    window.addEventListener(
      'scroll',
      function () {
        var currentScrollY = window.pageYOffset;
        var delta = currentScrollY - lastScrollY;

        if (currentScrollY < topBoundary) {
          upwardDistance = 0;
          window.gsap.to(header, {
            yPercent: 0,
            duration: 0.24,
            ease: 'power2.out',
            overwrite: true,
          });
        } else if (delta > 2) {
          upwardDistance = 0;
          window.gsap.to(header, {
            yPercent: -100,
            duration: 0.28,
            ease: 'power2.inOut',
            overwrite: true,
          });
        } else if (delta < -2) {
          upwardDistance += Math.abs(delta);
          if (upwardDistance >= revealDistance) {
            window.gsap.to(header, {
              yPercent: 0,
              duration: 0.24,
              ease: 'power2.out',
              overwrite: true,
            });
          }
        }

        lastScrollY = currentScrollY;
      },
      { passive: true }
    );
  }

  function normalizeFlavorImages(baseUrl) {
    var config = getConfig();
    (config.flavors || []).forEach(function (flavor) {
      flavor.image = baseUrl + flavor.id + '.png';
    });
  }

  function initCafe24Detail(options) {
    var settings = options || {};
    normalizeFlavorImages(settings.flavorBaseUrl || '/web/upload/custom/flavors/');

    var picker = initOptionPicker({
      selectors: {
        mount: '#custom-option-picker',
        nativeArea: '#product_option_area, .prdOption, .xans-product-option',
        nativeOptionRoot: '.ec-product-button, [module="product_option"] td',
        nativeSelectedList: '#totalProducts tbody, #option_box .option_products, .option_products',
      },
    });

    var defaultPackSize = getConfig().defaultPackSize;
    if (picker && defaultPackSize && typeof picker.selectPack === 'function') {
      picker.selectPack(defaultPackSize);
    }
  }

  window.DetailBoot = {
    formatPrice: formatPrice,
    createNativeMock: createNativeMock,
    applyProductMeta: applyProductMeta,
    initOptionPicker: initOptionPicker,
    initSmartHeader: initSmartHeader,
    initCafe24Detail: initCafe24Detail,
  };
})();

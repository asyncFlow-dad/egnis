(function () {
  'use strict';

  function boot() {
    var purchaseTotal = document.getElementById('purchase-total');
    var purchaseCount = document.getElementById('purchase-count');
    var cartBadge = document.getElementById('mobile-cart-badge');
    var shippingProgress = document.getElementById('shipping-progress');
    var shippingMessage = document.getElementById('shipping-message');
    var threshold =
      (window.OPTION_PICKER_CONFIG.product || {}).freeShippingThreshold || 40000;

    window.DetailBoot.createNativeMock({});
    var picker = window.DetailBoot.initOptionPicker();
    window.DetailBoot.applyProductMeta();
    window.DetailBoot.initSmartHeader('.detail-header');
    var defaultPackSize = (window.OPTION_PICKER_CONFIG || {}).defaultPackSize;
    if (picker && defaultPackSize && typeof picker.selectPack === 'function') {
      picker.selectPack(defaultPackSize);
    }

    document.addEventListener('detail:total-change', function (event) {
      if (!event.detail || typeof event.detail.cartTotalPrice !== 'number') return;

      var cartTotal = event.detail.cartTotalPrice;
      var displayTotal =
        typeof event.detail.displayTotalPrice === 'number'
          ? event.detail.displayTotalPrice
          : cartTotal;
      var count = event.detail.selectionCount || 0;

      if (purchaseTotal) purchaseTotal.textContent = '총 ' + window.DetailBoot.formatPrice(cartTotal);
      if (purchaseCount) purchaseCount.textContent = String(count);
      if (cartBadge) cartBadge.textContent = String(count);

      if (shippingProgress) {
        shippingProgress.max = threshold;
        shippingProgress.value = Math.min(threshold, displayTotal);
      }

      if (shippingMessage) {
        var remaining = threshold - displayTotal;
        shippingMessage.innerHTML =
          remaining > 0
            ? '<em>' +
              window.DetailBoot.formatPrice(remaining) +
              '</em> 더 담으면 <em>무료배송</em>'
            : '<em>무료배송</em> 조건을 달성했어요!';
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

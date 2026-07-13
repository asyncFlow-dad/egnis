(function () {
  'use strict';

  function getProductRows(root) {
    var values = {};
    var title = '';

    root.querySelectorAll('tr').forEach(function (row) {
      var heading = row.querySelector('th');
      var cell = row.querySelector('td');
      if (!cell) return;

      var label = heading ? heading.textContent.trim() : '';
      var value = cell.textContent.replace(/\s+/g, ' ').trim();
      if (label) values[label] = value;
      else if (!title) title = value;
    });

    return { title: title, values: values };
  }

  function getPrice(value) {
    return Number(String(value || '').replace(/[^0-9]/g, ''));
  }

  function renderProductSummary() {
    var source = document.querySelector(
      '.xans-product-detail .infoArea .xans-product-detaildesign'
    );
    if (!source || document.querySelector('.figma-product-summary')) return;

    var product = getProductRows(source);
    var originalPrice = getPrice(product.values['소비자가']);
    var salePrice = getPrice(product.values['판매가']);
    if (!product.title || !salePrice) return;

    var discount = originalPrice
      ? Math.round((1 - salePrice / originalPrice) * 100)
      : 0;
    var unitPrice = Math.round(salePrice / 10);
    var configProduct = (window.OPTION_PICKER_CONFIG || {}).product || {};
    var reviewScore = configProduct.reviewScore || '4.9';
    var reviewCount = Number(configProduct.reviewCount || 23504).toLocaleString('ko-KR');

    var summary = document.createElement('section');
    summary.className = 'figma-product-summary';
    summary.setAttribute('aria-label', '상품 요약');
    summary.innerHTML =
      '<div class="figma-product-summary__badges">' +
      '<strong>⚡ 온라인 최저가</strong><span>한끼통살 공식몰</span>' +
      '</div>' +
      '<h1 class="figma-product-summary__title"></h1>' +
      '<p class="figma-product-summary__description"></p>' +
      '<p class="figma-product-summary__original"></p>' +
      '<div class="figma-product-summary__price">' +
      '<strong class="figma-product-summary__discount"></strong>' +
      '<strong class="figma-product-summary__sale"></strong>' +
      '<span class="figma-product-summary__unit"></span>' +
      '</div>' +
      '<a class="figma-product-summary__coupon" href="/member/join.html">' +
      '<span>🎟️ 1초 가입 후 <strong>쿠폰팩 받기</strong></span><b>›</b>' +
      '</a>' +
      '<p class="figma-product-summary__review"></p>' +
      '<dl class="figma-product-summary__delivery">' +
      '<dt>출고정보</dt><dd><strong>🚚 오늘출발</strong><br>평일 14시 / 주말 9시 이전 결제시 당일출고<br><small>공휴일 제외, 주문량에 따라 최대 5영업일 이내 출고</small></dd>' +
      '<dt>배송비</dt><dd class="figma-product-summary__shipping"></dd>' +
      '</dl>';

    summary.querySelector('.figma-product-summary__title').textContent = product.title;
    summary.querySelector('.figma-product-summary__description').textContent =
      product.values['상품요약정보'] || '';
    summary.querySelector('.figma-product-summary__original').textContent =
      product.values['소비자가'] || '';
    summary.querySelector('.figma-product-summary__discount').textContent =
      discount ? discount + '%' : '';
    summary.querySelector('.figma-product-summary__sale').textContent =
      salePrice.toLocaleString('ko-KR') + '원';
    summary.querySelector('.figma-product-summary__unit').textContent =
      '(개당 ' + unitPrice.toLocaleString('ko-KR') + '원)';
    summary.querySelector('.figma-product-summary__review').textContent =
      '⭐ ' + reviewScore + ' · 리뷰 ' + reviewCount;
    summary.querySelector('.figma-product-summary__shipping').textContent =
      product.values['배송비'] || '';

    source.classList.add('figma-product-summary__source');
    source.parentNode.insertBefore(summary, source);
  }

  function boot() {
    renderProductSummary();
    window.DetailBoot.initCafe24Detail({
      flavorBaseUrl:
        'https://ecimg.cafe24img.com/pg3130b23671372075/tylersong/custom/flavors/',
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

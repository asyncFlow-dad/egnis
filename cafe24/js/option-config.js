/**
 * 골라담기 옵션 UI 설정
 *
 * packs 배열만 수정하면 됩니다.
 * packs[].variants 는 카페24 관리자 옵션값(예: 10개입_1)과 정확히 일치해야 합니다.
 */
window.OPTION_PICKER_CONFIG = {
  product: {
    name: "[골라담기] 한끼통살 통 닭가슴살 18종",
    subtitle: "최저가로 즐기는 통살 닭가슴살 100개 골라담기",
    basePrice: 24700,
    originalPrice: 33000,
    discountRate: 25,
    unitPrice: 2470,
    reviewScore: 4.9,
    reviewCount: 23504,
    freeShippingThreshold: 40000,
  },

  ui: {
    title: "옵션 선택 (필수)",
    subtitle: "",
    selectedListTitle: "선택한 구성",
    emptySelectionText: "아직 선택한 구성이 없습니다",
    completeButtonLabel: "선택완료",
    currencySuffix: "원",
  },

  // 맛 1스텝 = 10개입 고정 단위 (Figma "OO맛(10개입)" 표기 기준)
  flavorUnit: 10,

  // 페이지 진입 시 기본으로 펼칠 개입수 (없애려면 삭제 또는 null)
  defaultPackSize: 50,

  packs: [
    {
      packSize: 10,
      label: "10개입",
      variants: ["10개입_1", "10개입_2"],
      priceLabel: "24,700원",
      discountRate: 25,
      unitLabel: "1개 : 2,470원",
      additionalPrice: 0,
    },
    {
      packSize: 30,
      label: "30개입",
      variants: ["30개입_1", "30개입_2"],
      priceLabel: "70,500원",
      discountRate: 29,
      unitLabel: "1개 : 2,350원",
      highlightText: "가장 많이 사요",
      additionalPrice: 45800,
    },
    {
      packSize: 50,
      label: "50개입",
      variants: ["50개입_1", "50개입_2"],
      priceLabel: "111,500원",
      discountRate: 32,
      unitLabel: "1개 : 2,230원",
      additionalPrice: 86800,
    },
    {
      packSize: 100,
      label: "100개입",
      variants: ["100개입_1", "100개입_2"],
      priceLabel: "196,000원",
      discountRate: 41,
      unitLabel: "1개 : 1,960원",
      highlightBadge: "최대할인",
      additionalPrice: 171300,
    },
  ],

  // Figma 시안 기준 실제 맛 6종
  flavors: [
    {
      id: "tteokbokki",
      name: "떡볶이맛(10개입)",
      kcal: 130,
      protein: 18,
      tag: "신제품 출시!",
      image: "//ecimg.cafe24img.com/pg3130b23671372075/tylersong/custom/flavors/tteokbokki.png",
    },
    {
      id: "butter-chicken-curry",
      name: "버터치킨커리맛(10개입)",
      kcal: 105,
      protein: 18,
      soldOut: true,
      image: "//ecimg.cafe24img.com/pg3130b23671372075/tylersong/custom/flavors/butter-chicken-curry.png",
    },
    {
      id: "hot-seasoned-chicken",
      name: "핫양념치킨맛(10개입)",
      kcal: 125,
      protein: 19,
      image: "//ecimg.cafe24img.com/pg3130b23671372075/tylersong/custom/flavors/hot-seasoned-chicken.png",
    },
    {
      id: "chipotle-mayo",
      name: "치폴레마요맛(10개입)",
      kcal: 125,
      protein: 18,
      image: "//ecimg.cafe24img.com/pg3130b23671372075/tylersong/custom/flavors/chipotle-mayo.png",
    },
    {
      id: "honey-soy",
      name: "허니소이맛(10개입)",
      kcal: 125,
      protein: 18,
      image: "//ecimg.cafe24img.com/pg3130b23671372075/tylersong/custom/flavors/honey-soy.png",
    },
    {
      id: "king-galbi",
      name: "왕갈비맛(10개입)",
      kcal: 125,
      protein: 18,
      image: "//ecimg.cafe24img.com/pg3130b23671372075/tylersong/custom/flavors/king-galbi.png",
    },
  ],
};

// Trang giả lập, dựng theo cấu trúc thường gặp của 1688 / Taobao. KHÔNG phải HTML thật chép từ sàn:
// dùng để kiểm tra logic đọc dữ liệu, không chứng minh được bộ chọn khớp với giao diện sàn hiện tại.
export const page1688 = {
  url: 'https://detail.1688.com/offer/712345678901.html?spm=a',
  html: `<!doctype html><html><head><title>女士帆布包大容量托特包 - 阿里巴巴</title></head><body>
    <div class="title-content"><h1>女士帆布包大容量托特包 简约单肩包</h1></div>
    <div class="price-wrapper">
      <div class="price-original-sku"><span class="price-text">¥18.00</span></div>
      <div class="step-price"><span class="price-num">15.00</span><span>≥2件</span></div>
    </div>
    <div class="price-box">≥2件 ¥15.00 ≥100件 ¥13.50 ≥500件 ¥12.00</div>
    <div class="sale-info">90天内已售 1.2万+ 件 · 评价 356</div>
    <div class="shop-info"><span>回头率</span> <span>45%</span></div>
    <div class="offer-attr-list">
      <div class="offer-attr-item"><span class="offer-attr-item-name">材质</span><span class="offer-attr-item-value">帆布</span></div>
      <div class="offer-attr-item"><span class="offer-attr-item-name">颜色</span><span class="offer-attr-item-value">米白色,黑色</span></div>
      <div class="offer-attr-item"><span class="offer-attr-item-name">重量</span><span class="offer-attr-item-value">280g</span></div>
    </div>
    <script>window.__INIT_DATA = {"globalData":{"tempModel":{"offerTitle":"女士帆布包大容量托特包 简约单肩包","saledCount":12345},
      "orderParamModel":{"orderParam":{"skuParam":{"skuRangePrices":[{"beginAmount":"2","price":"15.00"},{"beginAmount":"100","price":"13.50"},{"beginAmount":"500","price":"12.00"}]}}},
      "featureAttributes":[{"name":"材质","values":["帆布"]},{"name":"颜色","values":["米白色","黑色"]},{"name":"重量","values":["280g"]},{"name":"风格","values":["简约"]}]}};</script>
  </body></html>`,
};

export const pageTaobao = {
  url: 'https://item.taobao.com/item.htm?id=81234567890&spm=x',
  html: `<!doctype html><html><head><title>夏季冰丝阔腿裤女-淘宝网</title></head><body>
    <div class="ItemHeader--root"><div class="ItemTitle--root"><h1 class="mainTitle--O1XCl8e2">夏季冰丝阔腿裤女 高腰垂感</h1></div></div>
    <div class="Price--root"><span class="Price--priceText--2nLbVda">39.90</span><span class="Price--originPrice">¥89</span></div>
    <div class="ItemHeader--salesDesc">已售 3000+</div>
    <div class="emphasisParamsInfoItem--x"><div class="emphasisParamsInfoItemTitle">面料</div><div class="emphasisParamsInfoItemSubTitle">冰丝</div></div>
    <div class="generalParamsInfoItem--y"><span class="generalParamsInfoItemTitle">尺码</span><span class="generalParamsInfoItemSubTitle">S M L XL</span></div>
    <div class="generalParamsInfoItem--y"><span class="generalParamsInfoItemTitle">颜色分类</span><span class="generalParamsInfoItemSubTitle">黑色 白色</span></div>
  </body></html>`,
};

export const pageTmallTable = {
  url: 'https://detail.tmall.com/item.htm?id=6001',
  html: `<!doctype html><html><head><title>保温杯 316不锈钢-tmall.com天猫</title></head><body>
    <h1>保温杯 316不锈钢 大容量</h1>
    <span class="tm-price">129.00</span>
    <div>月销量 2.5万+</div>
    <table class="tm-tableAttr"><tr><th>容量</th><td>500ml</td></tr><tr><th>材质</th><td>316不锈钢</td></tr><tr><th>毛重</th><td>0.45kg</td></tr></table>
  </body></html>`,
};

// Dựng theo ảnh chụp trang Tmall thật anh gửi ngày 16/12/2026 (giao diện mới): có nhãn "超值优选" trước tên,
// giá sau ưu đãi "店铺优惠后 ¥1998", giá trước ưu đãi "优惠前¥2271", tab "宝贝描述" có chữ title trong JSON.
export const pageTmallNew = {
  url: 'https://detail.tmall.com/item.htm?id=7012345&skuId=1',
  html: `<!doctype html><html><head><title>睿游folio7户外可骑行便携折叠野营营地车-tmall.com天猫</title></head><body>
    <div class="ShopHeader--root"><span class="shopName">睿游旗舰店</span></div>
    <div class="MainTitle--root"><span class="MainTitle--tag">超值优选</span><h1 class="MainTitle--mainTitle--2OrrwrD">超值优选 睿游folio7户外可骑行便携折叠野营营地车</h1></div>
    <div class="ItemHeader--salesDesc">已售 200+</div>
    <div class="Price--root">
      <div class="Price--priceWrap"><span class="Price--labelText">店铺优惠后</span><span class="Price--symbol">¥</span><span class="Price--priceText--2nLbVda">1998</span></div>
      <div class="Price--extraPrice"><span>优惠前</span><span class="Price--extraPriceText">¥2271</span></div>
    </div>
    <div>已享受: 官方立减12%省273元</div>
    <div class="Tabs--root"><span>用户评价</span><span>参数信息</span><span>图文详情</span></div>
    <script>window.__ICE_APP_CONTEXT__ = {"loaderData":{"home":{"data":{"res":{
      "tabs":[{"title":"宝贝描述"},{"title":"用户评价"}],
      "componentsVO":{"extensionInfoVO":{"infos":[{"title":"参数","items":[
        {"title":"品牌","text":["睿游"]},{"title":"型号","text":["Folio7"]},{"title":"材质","text":["铝合金"]},
        {"title":"承重","text":["150kg"]},{"title":"产品重量","text":["23kg"]},{"title":"收纳尺寸","text":["90*55*30cm"]}]}]}},
      "recommend":[{"title":"其他商品 户外折叠推车 大容量 露营车"}]
    }}}}};</script>
  </body></html>`,
};

// Tmall có nhiều phân loại (màu × cỡ), giá từng phân loại trong skuCore.sku2info, link có skuId
export const pageTmallSku = {
  url: 'https://detail.tmall.com/item.htm?id=589353667049&skuId=4367694716639',
  html: `<!doctype html><html><head><title>加厚纯棉袜子男士中筒袜-tmall.com天猫</title></head><body>
    <h1 class="MainTitle--mainTitle--x">加厚纯棉袜子男士中筒袜</h1>
    <div class="Price--root"><span class="Price--priceText--x">3.8</span></div>
    <div class="SkuContent--content">
      <div class="SkuContent--skuItem--a"><div class="ItemLabel--label"><span class="ItemLabel--labelText">颜色分类</span></div>
        <div class="SkuContent--valueItem--b SkuContent--isSelected--c"><span class="SkuContent--valueItemText--d">黑色</span></div>
        <div class="SkuContent--valueItem--b"><span class="SkuContent--valueItemText--d">白色</span></div></div>
      <div class="SkuContent--skuItem--a"><div class="ItemLabel--label"><span class="ItemLabel--labelText">尺码</span></div>
        <div class="SkuContent--valueItem--b"><span class="SkuContent--valueItemText--d">均码</span></div>
        <div class="SkuContent--valueItem--b"><span class="SkuContent--valueItemText--d">加大码</span></div></div>
    </div>
    <script>window.__ICE_APP_CONTEXT__ = {"loaderData":{"home":{"data":{"res":{
      "skuBase":{"props":[
        {"pid":"1627207","name":"颜色分类","values":[{"vid":"28341","name":"黑色"},{"vid":"28320","name":"白色"}]},
        {"pid":"20509","name":"尺码","values":[{"vid":"28383","name":"均码"},{"vid":"6145171","name":"加大码"}]}],
        "skus":[{"propPath":"1627207:28341;20509:28383","skuId":"4367694716639"},{"propPath":"1627207:28341;20509:6145171","skuId":"4367694716640"},
          {"propPath":"1627207:28320;20509:28383","skuId":"4367694716641"},{"propPath":"1627207:28320;20509:6145171","skuId":"4367694716642"}]},
      "skuCore":{"sku2info":{"0":{"price":{"priceText":"3.8-5.5"}},
        "4367694716639":{"price":{"priceText":"4.5"},"subPrice":{"priceText":"3.8"},"quantity":"999"},
        "4367694716640":{"price":{"priceText":"5.5"},"quantity":"20"},
        "4367694716641":{"price":{"priceText":"4.5"},"subPrice":{"priceText":"3.8"},"quantity":"0"},
        "4367694716642":{"price":{"priceText":"5.5"},"quantity":"12"}}},
      "componentsVO":{"extensionInfoVO":{"infos":[{"title":"参数","items":[{"title":"品牌","text":["某某"]},{"title":"材质","text":["棉"]},{"title":"厚薄","text":["加厚"]}]}]}}
    }}}}};</script>
  </body></html>`,
};

// 1688 có phân loại trong skuModel
export const page1688Sku = {
  url: 'https://detail.1688.com/offer/712345678902.html',
  html: `<!doctype html><html><head><title>儿童水杯 - 阿里巴巴</title></head><body>
    <h1 class="title-text">儿童水杯带吸管</h1>
    <script>window.__INIT_DATA = {"globalData":{"tempModel":{"offerTitle":"儿童水杯带吸管"},
      "orderParamModel":{"orderParam":{"skuParam":{"skuRangePrices":[{"beginAmount":2,"price":"6.50"},{"beginAmount":100,"price":"5.80"}]}}},
      "skuModel":{"skuProps":[{"prop":"颜色","value":[{"name":"粉色"},{"name":"蓝色"}]},{"prop":"容量","value":[{"name":"350ml"},{"name":"500ml"}]}],
        "skuInfoMap":{"粉色&gt;350ml":{"skuId":11,"specAttrs":"粉色&gt;350ml","canBookCount":500},
          "粉色&gt;500ml":{"skuId":12,"specAttrs":"粉色&gt;500ml","price":"7.20","canBookCount":300},
          "蓝色&gt;350ml":{"skuId":13,"specAttrs":"蓝色&gt;350ml","discountPrice":"6.10","price":"6.50","canBookCount":0}}}}};</script>
  </body></html>`,
};

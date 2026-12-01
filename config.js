/**
 * Venera Plus 官网配置文件
 * Android 下载会自动从最新 Release 获取对应架构安装包，无需手动维护版本号。
 */
window.VENERA_CONFIG = {
  appName: 'Venera Plus',
  tagline: '纯粹、自由的全能漫画阅读器',

  android: {
    minVersion: 'Android 8.0 及以上',
    latestReleaseApi: 'https://gitee.com/api/v5/repos/HG955/victory-release/releases/latest',
    releasesFallbackUrl: 'https://gitee.com/HG955/victory-release/releases',
    channels: [
      {
        id: 'arm64-v8a',
        label: 'ARM64-v8a',
        badge: '64位主流',
        desc: '适配绝大多数现代 64 位安卓手机，体积更小、性能更优',
        fileName: 'app-arm64-v8a-release.apk',
      },
      {
        id: 'armeabi-v7a',
        label: 'ARMv7a',
        badge: '32位设备',
        desc: '适配早期 32 位 ARM 处理器安卓设备',
        fileName: 'app-armeabi-v7a-release.apk',
      },
      {
        id: 'universal',
        label: '通用版 APK',
        badge: '全架构兼容',
        desc: '包含全部 CPU 架构支持，不确定设备架构或使用模拟器时可直接安装',
        fileName: 'app-release.apk',
      },
    ],
  },

  ios: {
    released: false,
    statusBadge: '暂未发布',
    metaLine: 'iOS 14.0 及以上 · 筹备适配中',
    noticeTitle: 'iOS 客户端暂未发布',
    noticeDesc: '当前仅开放 Android 版本下载，iOS 版正在筹备适配与测试中，暂未提供安装包或上架渠道，正式发布后将第一时间在此更新，敬请期待。',
    buttonText: '暂未发布 · 敬请期待',
  },

  faqs: [
    {
      q: 'Android 安装包应该选择哪个架构版本？',
      a: '页面会自动识别您的设备架构并推荐选中对应版本：主流 64 位安卓手机优先使用 ARM64-v8a，老款 32 位设备选择 ARMv7a；若无法确定、使用模拟器或安装提示不兼容，直接下载「通用版 APK」即可。',
    },
    {
      q: 'iOS 版本什么时候发布？',
      a: 'Venera Plus iOS 客户端目前暂未发布，正在进行适配与稳定性测试，暂不提供 IPA 安装包或应用商店下载。待正式版本就绪后，将第一时间在本官网开放获取，敬请期待。',
    },
    {
      q: '打开 APP 后需要自己找漫画源吗？',
      a: '无需折腾，Venera Plus 已默认内置 15+ 热门漫画源，安装打开即可搜索阅读。同时您也可以在「漫画源管理」中自由启用、更新，或导入自定义 JavaScript 漫画源脚本。',
    },
    {
      q: '本地漫画导入支持哪些格式？下载的漫画能导出吗？',
      a: '支持直接导入本地图片文件夹及常见漫画压缩包（ZIP / CBZ / 7z 等），方便管理个人收藏图库。对于应用内离线下载好的章节，也支持一键导出为 CBZ、PDF 或 EPUB 格式，便于归档或传输到墨水屏设备阅读。',
    },
    {
      q: '更换手机时如何迁移收藏和阅读进度？',
      a: '在「设置 → 数据同步」中配置您的 WebDAV 服务（如坚果云、Alist 或自建 NAS），即可随时将收藏夹、阅读历史、图片收藏及部分偏好设置加密同步至云端，在新设备上登录同一 WebDAV 即可一键恢复。',
    },
  ],
};

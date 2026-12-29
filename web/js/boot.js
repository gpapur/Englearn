/* Sayfa betikleri içerik hazır olunca başlar. */
(function (global) {
  "use strict";

  global.EngLearnBoot = {
    ready: function (fn) {
      if (global.ENGLEARN_READY) {
        fn();
        return;
      }
      document.addEventListener("englearn:ready", fn);
    }
  };
})(window);

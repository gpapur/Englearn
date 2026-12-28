/* Güvenli DOM yardımcıları. innerHTML kullanılmaz. */
(function (global) {
  "use strict";

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    var key;
    var value;
    var i;

    if (attrs) {
      for (key in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, key)) {
          continue;
        }
        value = attrs[key];
        if (value === null || value === undefined || value === false) {
          continue;
        }
        if (key === "className") {
          node.className = String(value);
        } else if (key === "text") {
          node.textContent = String(value);
        } else if (key === "dataset") {
          Object.keys(value).forEach(function (dataKey) {
            node.dataset[dataKey] = String(value[dataKey]);
          });
        } else if (key.indexOf("on") === 0) {
          continue;
        } else if (value === true) {
          node.setAttribute(key, "");
        } else {
          node.setAttribute(key, String(value));
        }
      }
    }

    if (children) {
      if (!Array.isArray(children)) {
        children = [children];
      }
      for (i = 0; i < children.length; i += 1) {
        append(node, children[i]);
      }
    }

    return node;
  }

  function append(parent, child) {
    if (child === null || child === undefined || child === false) {
      return;
    }
    if (typeof child === "string" || typeof child === "number") {
      parent.appendChild(document.createTextNode(String(child)));
      return;
    }
    parent.appendChild(child);
  }

  function clear(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function qs(selector, root) {
    return (root || document).querySelector(selector);
  }

  function qsa(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  global.EngLearnDom = {
    el: el,
    append: append,
    clear: clear,
    qs: qs,
    qsa: qsa
  };
})(window);

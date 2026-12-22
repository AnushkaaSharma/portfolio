// Contact section: "Send as email" opens a draft with the typed message.
(function () {
  var msg = document.getElementById('msg');
  var send = document.getElementById('send');
  var mailto = send.getAttribute('href');
  function updateMail() {
    send.href = msg.value ? mailto + '&body=' + encodeURIComponent(msg.value) : mailto;
  }
  msg.addEventListener('input', updateMail);
  updateMail(); // the browser may restore text after going back
})();

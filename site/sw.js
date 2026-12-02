self.addEventListener("push", e => {
  const {title,body,route} = e.data.json();
  e.waitUntil(self.registration.showNotification(title,{body,icon:"icon.png",data:{route}}));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = new URL("./", self.registration.scope);
  url.searchParams.set("route",e.notification.data.route);
  e.waitUntil(clients.openWindow(url.href));
});

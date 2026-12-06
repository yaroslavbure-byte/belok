// Only job: show notifications sent from GitHub Actions (Web Push) while the app is closed
self.addEventListener('push', e => {
  const m = e.data ? e.data.json() : { title: 'Форма', body: '' }
  e.waitUntil(self.registration.showNotification(m.title, { body: m.body, icon: 'icon-180.png', badge: 'icon-180.png' }))
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l.length ? l[0].focus() : clients.openWindow('./')))
})

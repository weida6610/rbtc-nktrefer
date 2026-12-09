const current = new URL(location.href);
const destination = new URL('./', current);
destination.search = current.search;
destination.searchParams.set('region', document.body.dataset.motionRegion);
if (current.searchParams.has('task')) destination.searchParams.set('panel', 'functional');
destination.hash = current.hash;
location.replace(destination);

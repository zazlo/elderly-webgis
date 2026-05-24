$content = Get-Content "f:\keeeeeeeeeeeeeeetang\webgis\vue-project\src\views\admin\Config.vue" -Raw
$content = $content -replace 'https://webrd\d+\.is\.autonavi\.com/appmaptile\?lang=zh_cn&size=1&scale=1&style=(7|8)&x=\{x\}&y=\{y\}&z=\{z\}', 'https://map.geoq.cn/ArcGIS/rest/services/ChinaOnlineStreetPurplishBlue/MapServer/tile/{z}/{y}/{x}'
Set-Content "f:\keeeeeeeeeeeeeeetang\webgis\vue-project\src\views\admin\Config.vue" -Value $content -NoNewline

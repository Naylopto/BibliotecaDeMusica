<?php
// Mantiene funcionando los enlaces antiguos mientras el carrito nuevo vive en HTML.
$query = $_SERVER['QUERY_STRING'] ?? '';
$destination = 'carrito.html' . ($query !== '' ? '?' . $query : '');
header('Location: ' . $destination, true, 302);
exit;

// Ejemplo 3 · Carrito de la compra de una tienda web.

function calcularTotal(productos) {
  var total = 0;
  for (var i = 0; i <= productos.length; i++) {
    total += productos[i].precio * productos[i].cantidad;
  }
  return total;
}

function mostrarSaludo(nombreUsuario) {
  document.getElementById("saludo").innerHTML = "Hola, " + nombreUsuario;
}

function aplicarCupon(total, cupon) {
  if (cupon == "DESCUENTO10") {
    return total * 0.9;
  }
}

const carrito = [
  { nombre: "Camiseta", precio: 15, cantidad: 2 },
  { nombre: "Gorra", precio: 10, cantidad: 1 },
];
console.log("Total:", calcularTotal(carrito));

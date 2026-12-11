
const sendEmail = require("./email");

// Convert money from piasters to EGP
const formatPrice = (amount = 0) => {
    return `${(amount / 100).toFixed(2)} EGP`;
};

// Escape HTML to keep user data safe inside email templates
const escapeHtml = (value = "") => {
    return String(value).replace(/[&<>"']/g, (char) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        };

    return entities[char];
    });
};

// Send order confirmation email
const sendOrderConfirmationEmail = async (order, user) => {
    const customerName =
    user.username || order.shippingAddress.fullName;

    const safeCustomerName = escapeHtml(customerName);

    const orderItems = order.items
        .map((item) => `
            <tr>
                <td>${escapeHtml(item.name)}</td>
                <td>${item.quantity}</td>
                <td>${formatPrice(item.price)}</td>
            </tr>
        `)
        .join("");

    const subject = `Order Confirmation - #${order._id}`;

    const text = `
        Hello ${customerName},

            Your order has been successfully placed.

        Order ID: ${order._id}
        Total: ${formatPrice(order.totalPrice)}
        Status: ${order.status}

        Thank you for shopping with us!
    `;

    const html = `
        <div style="font-family: Arial, sans-serif;">
            <h2>Order Confirmation</h2>
            <p>Hello ${safeCustomerName},</p>
            <p>Your order has been successfully placed.</p>

            <h3>Order Details</h3>
            <p><strong>Order ID:</strong> ${order._id}</p>

            <table border="1" cellpadding="8" cellspacing="0">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Quantity</th>
                        <th>Price</th>
                    </tr>
                </thead>
                <tbody>
                    ${orderItems}
                </tbody>
            </table>

      <p>Subtotal: ${formatPrice(order.subtotal)}</p>
      <p>Shipping: ${formatPrice(order.shippingFee)}</p>
      <p>Tax: ${formatPrice(order.tax)}</p>
      <p>Discount: ${formatPrice(order.discount)}</p>
      <h3>Total: ${formatPrice(order.totalPrice)}</h3>

      <p>Thank you for shopping with us!</p>
    </div>
  `;

  return sendEmail({
    email: user.email,
    subject,
    text,
    html,
  });
};

// Send order status update email
const sendOrderStatusEmail = async (order, user, oldStatus) => {
    if (oldStatus === order.status) return null;

    const customerName =
        user.username || order.shippingAddress.fullName;

    const safeCustomerName = escapeHtml(customerName);

  const newStatus = escapeHtml(order.status);
  const previousStatus = escapeHtml(oldStatus);

  const subject = `Order Status Update - #${order._id}`;

  const text = `
Hello ${customerName},

Your order status has been updated.

Order ID: ${order._id}
Previous Status: ${oldStatus}
New Status: ${order.status}

Thank you for shopping with us!
  `;

  const html = `
    <div style="font-family: Arial, sans-serif;">
      <h2>Order Status Update</h2>
      <p>Hello ${safeCustomerName},</p>
      <p>Your order status has been updated.</p>

      <p><strong>Order ID:</strong> ${order._id}</p>
      <p><strong>Previous Status:</strong> ${previousStatus}</p>
      <p><strong>New Status:</strong> ${newStatus}</p>

      <p>Thank you for shopping with us!</p>
    </div>
  `;

  return sendEmail({
    email: user.email,
    subject,
    text,
    html,
  });
};

module.exports = {
  sendOrderConfirmationEmail,
  sendOrderStatusEmail,
};

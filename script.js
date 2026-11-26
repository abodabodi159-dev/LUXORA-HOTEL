
// الاتصال بقاعدة بيانات LUXORA HOTEL
const SUPABASE_URL = "https://vsepxnxjwmzlwblahccn.supabase.co";

const SUPABASE_KEY = "sb_publishable_gQIshtVU31vVeWrZKrC_Bg_IelGFSIL";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("bookingForm");
    const name = document.getElementById("customerName");
    const phone = document.getElementById("customerPhone");
    const checkin = document.getElementById("checkin");
    const checkout = document.getElementById("checkout");
    const guests = document.getElementById("guests");
    const message = document.getElementById("bookingMessage");

    if (!form) return;

    const today = new Date();
    const todayString = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");

    checkin.min = todayString;
    checkout.min = todayString;

    checkin.addEventListener("change", function () {
        checkout.min = checkin.value || todayString;

        if (checkout.value && checkout.value <= checkin.value) {
            checkout.value = "";
        }
    });

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        message.textContent = "جارٍ إرسال طلب الحجز...";

        if (!name.value.trim() || !phone.value.trim()) {
            message.textContent = "يرجى إدخال الاسم ورقم الهاتف.";
            return;
        }

        if (checkin.value < todayString) {
            message.textContent = "تاريخ الوصول غير صحيح.";
            return;
        }

        if (checkout.value <= checkin.value) {
            message.textContent = "تاريخ المغادرة يجب أن يكون بعد الوصول.";
            return;
        }

        const booking = {
            customer_name: name.value.trim(),
            customer_phone: phone.value.trim(),
            checkin: checkin.value,
            checkout: checkout.value,
            guests: Number(guests.value)
        };

        const { error } = await db
    .from("bookings")
    .insert([booking]);

        if (error) {
            console.error("Booking error:", error);
            message.textContent =
                "تعذر حفظ الحجز. يرجى المحاولة مرة أخرى.";
            return;
        }

        message.textContent =
            "تم إرسال طلب حجزك بنجاح! سنتواصل معك قريباً.";

        form.reset();

        checkin.min = todayString;
        checkout.min = todayString;
    });
});

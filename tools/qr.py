import qrcode
from PIL import Image, ImageDraw, ImageFont
import sys
name = sys.argv[1]
url = "https://solidapollo.github.io/sudoku/?fuer=" + name
q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, box_size=20, border=2)
q.add_data(url); q.make(fit=True)
qr = q.make_image(fill_color="#2b2a28", back_color="#fffdf8").convert("RGB")
W = 1200; H = 1700
card = Image.new("RGB", (W, H), "#f6f1e7")
d = ImageDraw.Draw(card)
fb = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 80)
fr = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 46)
d.text((W/2, 110), "Frohe Weihnachten,", font=fb, fill="#2b2a28", anchor="mm")
d.text((W/2, 210), name + "!", font=fb, fill="#2f5fb3", anchor="mm")
d.text((W/2, 300), "Dein eigenes Sudoku – ganz ohne Werbung", font=fr, fill="#7a7468", anchor="mm")
qr = qr.resize((860, 860), Image.NEAREST)
card.paste(qr, ((W-860)//2, 380))
d.text((W/2, 1320), "Mit der Handy-Kamera scannen", font=fr, fill="#2b2a28", anchor="mm")
d.text((W/2, 1400), "und dann „Zum Home-Bildschirm“ wählen.", font=fr, fill="#2b2a28", anchor="mm")
d.text((W/2, 1560), "Von Luca ❤", font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 60), fill="#2f5fb3", anchor="mm")
card.save(f"/mnt/project-files/sudoku-app/qr-karte-{name.lower()}.png")

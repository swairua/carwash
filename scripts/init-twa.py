import subprocess, os, sys

answers = [
    'Y',  # create dir
    'carwash-768y.onrender.com',  # domain
    '/',  # url path
    'CarWash Demo',  # app name
    'CarWash',  # launcher name
    'com.carwash.demo',  # application id
    'standalone',  # display mode
    '#0F766E',  # status bar color
    '#0F766E',  # nav color
    '#000000',  # nav color dark
    '#000000',  # nav divider color
    '#000000',  # nav divider dark
    '#F3F6F8',  # background color
    '#F3F6F8',  # splash color
    '300',  # splash fade out
    'yes',  # enable notifications
    'no',  # location delegation
    'https://carwash-768y.onrender.com/icon-512.png',  # icon url
    'https://carwash-768y.onrender.com/icon-512-maskable.png',  # maskable icon
    '',  # monochrome icon (skip)
    'no',  # include app shortcuts
    'yes',  # signing key - generate
    './android.keystore',  # key path
    'android',  # key alias
    'carwash123',  # keystore password
    'carwash123',  # key password
    'CarWash',  # first and last name
    'CarWash Demo',  # organizational unit
    'CarWash',  # organization
    'Nairobi',  # city
    'Nairobi',  # state
    'KE',  # country
]

p = subprocess.Popen(
    ['bubblewrap.cmd', 'init', '--manifest', 'http://localhost:8089/manifest.webmanifest', '--directory', 'android-twa'],
    stdin=subprocess.PIPE,
    stdout=subprocess.PIPE,
    stderr=subprocess.STDOUT,
    text=True,
    cwd=r'C:\xampp\htdocs\carwash',
    shell=True
)
try:
    out = p.communicate(input='\n'.join(answers) + '\n', timeout=180)[0]
except subprocess.TimeoutExpired:
    p.kill()
    out = p.communicate()[0]
    print('TIMEOUT')
print('EXIT', p.returncode)
# print tail
lines = out.splitlines()
for line in lines[-120:]:
    print(line)

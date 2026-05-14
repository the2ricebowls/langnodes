import requests
from bs4 import BeautifulSoup

params = {
    'MENU_ID': '10301',
}

data = {
    'CMM_TEST_VAL': 'test',
    'sBUSI_GB': 'PASS_NO',
    'sBUSI_GBNO': 'E04740052',
    'ssBUSI_GBNO': 'E04740052',
    'pRADIOSEARCH': 'gb03',
    'sEK_NM': 'TANG THI LOAN',
    'sFROMDATE': '2003-06-23',
    'sMainPopUpGB': 'main',
    'TRAN_TYPE': 'ComSubmit',
    'SE_FLAG_YN': '',
    'LANG_TYPE': 'EN',
}

response = requests.post('https://visa.go.kr/openPage.do', params=params, data=data)

# Parse HTML response
soup = BeautifulSoup(response.content, 'html.parser')

# Find element with id PROC_STS_CDNM_1
element = soup.find(id='PROC_STS_CDNM_1')

if element:
    print(f"Text from PROC_STS_CDNM_1: {element.get_text(strip=True)}")
else:
    print("Element with id 'PROC_STS_CDNM_1' not found")
    print("\nFull response:")
    print(response.content.decode('utf-8', errors='ignore'))
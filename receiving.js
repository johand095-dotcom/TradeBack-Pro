const RECEIVING_DATABASE_KEY = 'eltReceivingDatabase';
const RECEIVING_ACTIVE_KEY = 'eltReceivingActive';
const RECEIVING_DRAFT_KEY = 'eltReceivingDraft';
const RECEIVING_IMAGE_MAX_WIDTH = 800;
const RECEIVING_IMAGE_MAX_HEIGHT = 800;
const RECEIVING_IMAGE_QUALITY = 0.48;

const MAX_ARRIVAL_PHOTOS_PER_VIEW = 1;
const MAX_CHECKLIST_PHOTOS_PER_ITEM = 3;
/* ========= SUPABASE ========= */


const SUPABASE_URL = 'https://upkmtznkhfbwadofaxno.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Al-SumF_BuGOzzwpIX_yBw_LwGJUYet';

const supabaseClient =
    window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );
/* ========= AUTHENTICATION ========= */

let receivingSession = null;

function setReceivingLoginMessage(
  message,
  isError = true
) {
  const element =
    document.getElementById(
      'receivingLoginMessage'
    );

  if (!element) return;

  element.innerText = message;
  element.style.color =
    isError ? '#b42318' : '#157347';
}

function showReceivingLogin() {
  const screen =
    document.getElementById(
      'receivingLoginScreen'
    );

  if (screen) {
    screen.style.display = 'flex';
  }
}

function hideReceivingLogin() {
  const screen =
    document.getElementById(
      'receivingLoginScreen'
    );

  if (screen) {
    screen.style.display = 'none';
  }
}

async function signInReceivingUser() {
  const email =
    document.getElementById(
      'receivingLoginEmail'
    )?.value.trim();

  const password =
    document.getElementById(
      'receivingLoginPassword'
    )?.value;

  const button =
    document.getElementById(
      'receivingLoginButton'
    );

  if (!email || !password) {
    setReceivingLoginMessage(
      'Please enter your email address and password.'
    );
    return;
  }

  if (button) {
    button.disabled = true;
    button.innerText = 'Signing in...';
  }

  setReceivingLoginMessage(
    'Checking your account...',
    false
  );

  const { data, error } =
    await supabaseClient.auth
      .signInWithPassword({
        email,
        password
      });

  if (button) {
    button.disabled = false;
    button.innerText = 'Sign In';
  }

  if (error) {
    console.error(
      'Supabase sign-in failed:',
      error
    );

    setReceivingLoginMessage(
      'Sign-in failed. Please check your email address and password.'
    );

    return;
  }

  receivingSession = data.session;
  if (!await window.eltModuleGuard(supabaseClient,'receiving',receivingSession?.user?.id)) { showReceivingLogin(); return; }

  setReceivingLoginMessage(
    'Signed in successfully.',
    false
  );

  hideReceivingLogin();

  if (!receivingAppReady) {
    initReceiving();
  }

  await syncReceivingDatabaseFromSupabase();
  await refreshReceivingAdministratorAccess();
}



async function signOutReceivingUser() {
  await supabaseClient.auth.signOut();

  receivingSession = null;
  receivingAppReady = false;

  showReceivingLogin();
}

async function initReceivingCloudAccess() {
  const {
    data: { session },
    error
  } =
    await supabaseClient.auth.getSession();

  if (error) {
    console.error(
      'Could not read Supabase session:',
      error
    );
  }

  receivingSession = session;

 if (session) {
    if (!await window.eltModuleGuard(supabaseClient,'receiving',session.user.id)) { showReceivingLogin(); return; }
    hideReceivingLogin();
    initReceiving();

    await syncReceivingDatabaseFromSupabase();
    await refreshReceivingAdministratorAccess();

} else {
    showReceivingLogin();
}

  supabaseClient.auth.onAuthStateChange(
    (event, nextSession) => {
      receivingSession = nextSession;

      if (event === 'SIGNED_OUT') {
        receivingAppReady = false;
        showReceivingLogin();
      }
    }
  );
}
function isStorageQuotaError(error) {
  return (
    error?.name === 'QuotaExceededError' ||
    error?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error?.code === 22 ||
    error?.code === 1014
  );
}

function showReceivingStorageFullMessage() {
  alert(
    'Browser storage is full.\n\n' +
    'Please download any important reports and delete older test records or unnecessary drafts before continuing.\n\n' +
    'The most recent photo or change could not be saved.'
  );
}

// Update this list before publishing if additional recipients are required.
const RECEIVING_EMAIL_RECIPIENTS = [
  'johand@eltgroup.co.za',
  'fredb@eltgroup.co.za',
  'chantald@eltgroup.co.za',
  'sreenathp@eltgroup.co.za',
  'venecia@eltgroup.co.za',
  'nadiab@eltgroup.co.za',
  'paulam@eltgroup.co.za',
  'corliad@eltgroup.co.za',
  'xandre@eltgroup.co.za',
  'josep@eltgroup.co.za',

 

];

const RECEIVING_CHECKLIST = [
  'VIN Plate','PDI Certificate','Spare Key','Spare Wheel','Central Locking',
  'Locking Mechanisms','Jack','Wheel Spanner','Tool Kit','Chock Blocks',
  'Mirrors RH','Mirrors LH','Windscreen','Windows RH','Windows LH','Roof',
  'Door Handle RH','Door Handle LH','Fifth Wheel','Tail Board','Mudguards',
  'Dashboard','Curtains','Cubby Holes','Hood Lining','Driver Seat',
  'Passenger Seat','Carpets','Rear bunk bed','Air Suzie pipes','Electrical Suzie',
  'Hooter','Tail lights','Head Lights','Fog Lamps','Side Marker Lamps','Paint','Other'
];

const ARRIVAL_PHOTO_TYPES = [
  { id: 'front', label: 'Front View', required: true },
  { id: 'rear', label: 'Rear View', required: true },
  { id: 'left', label: 'Left Side View', required: true },
  { id: 'right', label: 'Right Side View', required: true },
  { id: 'vin', label: 'VIN Plate', required: false },
    { id: 'stampedVin', label: 'Stamped VIN Number', required: true },
  { id: 'enginePlate', label: 'Engine Plate', required: true },
  { id: 'odometer', label: 'Odometer', required: false }
];

let receivingState = { items: {}, arrivalPhotos: {} };
let receivingCloudRecords = [];
let receivingAppReady = false;
let receivingSignatureHasInk = false;

function receivingField(id) {
  return document.getElementById(id)?.value || '';
}

function createReceivingNo() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `RCV-${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}-${Math.floor(1000 + Math.random()*9000)}`;
}

function getReceivingDatabase() {
  try {
    return JSON.parse(localStorage.getItem(RECEIVING_DATABASE_KEY) || '[]');
  } catch (error) {
    console.error('Could not read receiving database:', error);
    return [];
  }
}

function getAllReceivingRecords() {

    const localRecords =
        getReceivingDatabase();

    const mergedMap =
        new Map();

    receivingCloudRecords.forEach(
        record => {
            mergedMap.set(
                record.receivingNo,
                record
            );
        }
    );

    localRecords.forEach(
        record => {

            const cloudRecord =
                mergedMap.get(
                    record.receivingNo
                );

            if (
                !cloudRecord ||
                new Date(
                    record.updatedAt || 0
                ) >=
                new Date(
                    cloudRecord.updatedAt || 0
                )
            ) {
                mergedMap.set(
                    record.receivingNo,
                    record
                );
            }
        }
    );

    return Array.from(
        mergedMap.values()
    ).sort(
        (a, b) =>
            new Date(
                b.updatedAt || 0
            ) -
            new Date(
                a.updatedAt || 0
            )
    );
}

function saveReceivingDatabase(records) {
  try {
    const lightweightRecords =
      (records || []).map(record => ({
        ...record,
        state: compactReceivingStateForStorage(record.state)
      }));

    localStorage.setItem(
      RECEIVING_DATABASE_KEY,
      JSON.stringify(lightweightRecords)
    );

    return true;
  } catch (error) {
    console.error(
      'Could not save receiving database:',
      error
    );

    if (isStorageQuotaError(error)) {
      showReceivingStorageFullMessage();
    } else {
      alert(
        'The receiving database could not be saved.'
      );
    }

    const status =
      document.getElementById(
        'receivingAutosaveStatus'
      );

    if (status) {
      status.innerText =
        'Storage full — record not saved';
    }

    return false;
  }
}

async function syncReceivingDatabaseFromSupabase() {
    try {
        const {
            data,
            error
        } = await supabaseClient
            .from('receivings')
            .select(`
                receiving_no,
                stock_no,
                vin,
                make,
                model,
                received_date,
                received_time,
                controller,
                location,
                status,
                result,
                report,
                created_at,
                updated_at
            `)
            .order('updated_at', {
                ascending: false
            });

        if (error) {
            throw error;
        }

        const cloudRecords =
            (data || []).map(
                row => {

                    const report =
                        row.report || {};

                    return {
                        receivingNo:
                            row.receiving_no,

                        status:
                            row.status || 'Draft',

                        result:
                            row.result || 'Incomplete',

                        fields:
                            report.fields || {
                                stockNumber:
                                    row.stock_no || '',
                                receivingVin:
                                    row.vin || '',
                                receivingMake:
                                    row.make || '',
                                receivingModel:
                                    row.model || '',
                                receivedDate:
                                    row.received_date || '',
                                receivedTime:
                                    row.received_time || '',
                                receivingController:
                                    row.controller || '',
                                receivingLocation:
                                    row.location || ''
                            },

                        state:
                            report.state || {
                                items: {},
                                arrivalPhotos: {}
                            },

                        signature:
                            report.signature || null,

                        checklist:
                            report.checklist || {},

                        controllerComments:
                            report.controllerComments || '',

                        damageSummary:
                            report.damageSummary || '',

                        createdAt:
                            report.createdAt ||
                            row.created_at ||
                            null,

                        completedAt:
                            report.completedAt ||
                            null,

                        updatedAt:
                            report.updatedAt ||
                            row.updated_at ||
                            null
                    };
                }
            );

        const localRecords =
            getReceivingDatabase();

        const mergedMap =
            new Map();

        localRecords.forEach(
            record => {
                mergedMap.set(
                    record.receivingNo,
                    record
                );
            }
        );

        cloudRecords.forEach(
            record => {

                const existing =
                    mergedMap.get(
                        record.receivingNo
                    );

                if (
                    !existing ||
                    new Date(
                        record.updatedAt || 0
                    ) >=
                    new Date(
                        existing.updatedAt || 0
                    )
                ) {
                    mergedMap.set(
                        record.receivingNo,
                        record
                    );
                }
            }
        );

       receivingCloudRecords =
    cloudRecords;

renderReceivingLibrary();
updateReceivingDashboard();

console.log(
    'Receiving records loaded from Supabase:',
    receivingCloudRecords.length
);

return true;

    } catch (error) {

        console.error(
            'Could not sync receiving records from Supabase:',
            error
        );

        return false;
    }
}

function upsertReceiving(record) {
  const records = getReceivingDatabase();
  const index = records.findIndex(r => r.receivingNo === record.receivingNo);
  if (index >= 0) records[index] = record;
  else records.push(record);
  records.sort((a,b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  const saved = saveReceivingDatabase(records);
  if (saved) localStorage.setItem(RECEIVING_ACTIVE_KEY, record.receivingNo);
  return saved;
}
const RECEIVING_SITE_MAP =
    new Image();

RECEIVING_SITE_MAP.src =
    './assets/receiving-site-map.jpg';

const RECEIVING_SITE_MAP_READY =
    new Promise((resolve, reject) => {

        RECEIVING_SITE_MAP.onload =
            () => resolve();

        RECEIVING_SITE_MAP.onerror =
            () => reject(
                new Error(
                    'Receiving site map could not be loaded.'
                )
            );
    });

function compressReceivingImage(
    file,
    stampData = null,
    maxWidth = RECEIVING_IMAGE_MAX_WIDTH,
    maxHeight = RECEIVING_IMAGE_MAX_HEIGHT,
    quality = RECEIVING_IMAGE_QUALITY
) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => {
      reject(
        new Error('Unable to read the selected image.')
      );
    };

    reader.onload = event => {
      const image = new Image();

      image.onerror = () => {
        reject(
          new Error('Unable to process the selected image.')
        );
      };

     image.onload = async () => {
      try {
    await RECEIVING_SITE_MAP_READY;
} catch (error) {
    console.warn(
        'Receiving site map unavailable:',
        error
    );
}
        const scale = Math.min(
          1,
          maxWidth / image.width,
          maxHeight / image.height
        );

        const width = Math.max(
          1,
          Math.round(image.width * scale)
        );

        const height = Math.max(
          1,
          Math.round(image.height * scale)
        );

        const canvas = document.createElement('canvas');

        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext('2d', {
          alpha: false
        });

        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);

        context.drawImage(
          image,
          0,
          0,
          width,
          height
        );

if (stampData) {

    const padding =
        Math.max(
            18,
            Math.round(width * 0.02)
        );

    const fontSize =
        Math.max(
            22,
            Math.round(width * 0.026)
        );

    const lineHeight =
        Math.round(fontSize * 1.35);

 const hasStreetAddress =
    Boolean(
        stampData.streetAddress
    );

context.font =
    `bold ${fontSize}px Arial`;

const availableTextWidth =
    Math.max(
        120,
        Math.round(width * 0.62)
    );

function wrapTextLines(
    text,
    maxWidth
) {
    if (!text) return [];

    const words =
        String(text)
            .split(/\s+/);

    const lines = [];
    let currentLine = '';

    words.forEach(
        word => {
            const testLine =
                currentLine
                    ? `${currentLine} ${word}`
                    : word;

            const testWidth =
                context.measureText(
                    testLine
                ).width;

            if (
                testWidth > maxWidth &&
                currentLine
            ) {
                lines.push(
                    currentLine
                );

                currentLine =
                    word;
            } else {
                currentLine =
                    testLine;
            }
        }
    );

    if (currentLine) {
        lines.push(
            currentLine
        );
    }

    return lines;
}

const streetAddressLines =
    hasStreetAddress
        ? wrapTextLines(
            stampData.streetAddress,
            availableTextWidth
        )
        : [];

const textLineCount =
    3 +
    streetAddressLines.length;

const panelHeight =
    Math.max(
        (lineHeight * textLineCount) +
        (padding * 2),
        Math.round(
            width * 0.15
        )
    );

const panelY =
    height - panelHeight;

    context.fillStyle =
        'rgba(0, 0, 0, 0.70)';

    context.fillRect(
        0,
        panelY,
        width,
        panelHeight
    );

   

/* ========================================
   DRAW LOCATION MAP
   ======================================== */

const mapGap =
    Math.round(padding * 0.8);

const mapHeight =
    panelHeight - (padding * 2);

const mapWidth =
    Math.round(mapHeight * 1.05);

const mapX =
    padding;

const mapY =
    panelY + padding;

if (
    RECEIVING_SITE_MAP.complete &&
    RECEIVING_SITE_MAP.naturalWidth > 0
) {
    context.drawImage(
        RECEIVING_SITE_MAP,
        mapX,
        mapY,
        mapWidth,
        mapHeight
    );
}

    context.fillStyle =
        '#ffffff';

    context.font =
        `bold ${fontSize}px Arial`;

    context.textBaseline =
        'top';

       const textX =
    mapX +
    mapWidth +
    mapGap; 
let textY =
    panelY + padding;

if (stampData.locationText) {

    context.fillText(
        stampData.locationText,
        textX,
        textY
    );

    textY += lineHeight;
}

if (streetAddressLines.length) {

    streetAddressLines.forEach(
        line => {

            context.fillText(
                line,
                textX,
                textY
            );

            textY +=
                lineHeight;
        }
    );
}

context.fillText(
    `Lat ${Number(
        stampData.latitude
    ).toFixed(6)}°  Long ${Number(
        stampData.longitude
    ).toFixed(6)}°`,
    textX,
    textY
);

textY += lineHeight;

context.fillText(
    stampData.dateTimeText || '',
    textX,
    textY
);


}

        resolve(
          canvas.toDataURL(
            'image/jpeg',
            quality
          )
        );
      };

      image.src = event.target.result;
    };

    reader.readAsDataURL(file);
  });
}

function initReceiving() {
  receivingAppReady = false;

  // One-time lightweight rewrite removes legacy Base64 photos
  // that previously exhausted browser storage.
  try {
    const existingRecords = getReceivingDatabase();
    if (existingRecords.length) {
      saveReceivingDatabase(existingRecords);
    }
  } catch (error) {
    console.warn('Receiving local storage cleanup skipped:', error);
  }
  renderArrivalPhotos();
  renderReceivingChecklist();
  initReceivingSignature();

 const draftReceivingNo =
    localStorage.getItem(RECEIVING_DRAFT_KEY);

if (draftReceivingNo) {

    const draftRecord =
        getReceivingDatabase().find(
            item => item.receivingNo === draftReceivingNo
        );

    if (draftRecord) {

        loadReceivingRecord(draftRecord, false);

    } else {

        localStorage.removeItem(RECEIVING_DRAFT_KEY);

        document.getElementById('receivingNo').value = createReceivingNo();
        document.getElementById('receivedDate').valueAsDate = new Date();
        document.getElementById('receivedTime').value =
            new Date().toTimeString().slice(0,5);
    }

} else {

    document.getElementById('receivingNo').value = createReceivingNo();
    document.getElementById('receivedDate').valueAsDate = new Date();
    document.getElementById('receivedTime').value =
        new Date().toTimeString().slice(0,5);

} 

  receivingAppReady = true;
  calculateReceivingResult();
  renderReceivingLibrary();
  updateReceivingDashboard();
}

function renderArrivalPhotos() {
  const wrap = document.getElementById('arrivalPhotoGrid');
  wrap.innerHTML = '';
  ARRIVAL_PHOTO_TYPES.forEach(type => {
    receivingState.arrivalPhotos[type.id] = receivingState.arrivalPhotos[type.id] || [];
    const card = document.createElement('div');
    card.className = 'arrival-photo-card';
    card.innerHTML = `
      <strong>${type.label}${type.required ? ' *' : ''}</strong>
      <input type="file" accept="image/*" capture="environment" onchange="addArrivalPhoto('${type.id}', this.files)" />
      <div id="arrival_${type.id}" class="photo-list"></div>
    `;
    wrap.appendChild(card);
    refreshArrivalPhotos(type.id);
  });
}

function getCurrentGpsPosition() {
    return new Promise((resolve, reject) => {

        if (!navigator.geolocation) {
            reject(
                new Error(
                    'Geolocation is not supported on this device.'
                )
            );
            return;
        }

        navigator.geolocation.getCurrentPosition(
            position => {

                resolve({
                    latitude:
                        position.coords.latitude,

                    longitude:
                        position.coords.longitude,

                    accuracy:
                        position.coords.accuracy,

                    capturedAt:
                        new Date().toISOString()
                });
            },

            error => {
                reject(error);
            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }
        );
    });
}

const RECEIVING_BRANCH_ADDRESSES = {
    'JHB South': {
        locationText: 'Johannesburg, Gauteng, South Africa',
        streetAddress: ''
    }
};

function getReceivingBranchLocation() {
    const branchInput =
        document.getElementById('branch') ||
        document.getElementById('branchLocation') ||
        document.querySelector('[name="branch"]') ||
        document.querySelector('[name="branch_location"]');

    const branchName =
        branchInput?.value?.trim() || '';

    return {
        branchName,
        branchLocation:
            RECEIVING_BRANCH_ADDRESSES[branchName] || null
    };
}

async function reverseGeocodeLocation(
    latitude,
    longitude
) {

    try {

        const url =
            `https://nominatim.openstreetmap.org/reverse` +
            `?format=jsonv2` +
            `&lat=${encodeURIComponent(latitude)}` +
            `&lon=${encodeURIComponent(longitude)}` +
            `&zoom=18` +
            `&addressdetails=1`;

        const response =
            await fetch(
                url,
                {
                    headers: {
                        'Accept-Language': 'en'
                    }
                }
            );

        if (!response.ok) {
            throw new Error(
                `Reverse geocoding failed: ${response.status}`
            );
        }

        const data =
            await response.json();

        const address =
            data.address || {};

        const city =
            address.city ||
            address.town ||
            address.village ||
            address.municipality ||
            '';

        const province =
            address.state ||
            '';

        const country =
            address.country ||
            '';

        const locationText =
            [
                city,
                province,
                country
            ]
                .filter(Boolean)
                .join(', ');

        const houseNumber =
    address.house_number || '';

const road =
    address.road ||
    address.street ||
    '';

const suburb =
    address.suburb ||
    address.neighbourhood ||
    address.city_district ||
    '';

const postcode =
    address.postcode ||
    '';

const streetAddress =
    [
        [houseNumber, road]
            .filter(Boolean)
            .join(' '),

        suburb,

        city,

        postcode,

        country
    ]
        .filter(Boolean)
        .join(', ');

        return {
            locationText,
            streetAddress
        };

    } catch (error) {

        console.warn(
            'Reverse geocoding unavailable:',
            error
        );

        return {
            locationText: '',
            streetAddress: ''
        };
    }
}

function dataUrlToBlob(dataUrl) {

    const parts =
        dataUrl.split(',');

    const mimeMatch =
        parts[0].match(
            /:(.*?);/
        );

    const mimeType =
        mimeMatch
            ? mimeMatch[1]
            : 'image/jpeg';

    const binary =
        atob(parts[1]);

    const bytes =
        new Uint8Array(
            binary.length
        );

    for (
        let i = 0;
        i < binary.length;
        i++
    ) {
        bytes[i] =
            binary.charCodeAt(i);
    }

    return new Blob(
        [bytes],
        {
            type: mimeType
        }
    );
}
const ELT_SITE_LOCATION = {
    city: 'Johannesburg, Gauteng, South Africa',
    address: '101 Turffontein Rd, Stafford, Johannesburg, 2197, South Africa',
    latitude: '-26.233693',
    longitude: '28.042446'
};

async function stampReceivingPhoto(blob) {
    const imageBitmap = await createImageBitmap(blob);

    const canvas = document.createElement('canvas');
    canvas.width = imageBitmap.width;
    canvas.height = imageBitmap.height;

    const ctx = canvas.getContext('2d');

    // Draw the original photograph
    ctx.drawImage(
        imageBitmap,
        0,
        0,
        canvas.width,
        canvas.height
    );

    // -----------------------------------------
    // STAMP AREA
    // -----------------------------------------

    const stampHeight = Math.round(canvas.height * 0.23);
    const stampY = canvas.height - stampHeight;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';

    ctx.fillRect(
        0,
        stampY,
        canvas.width,
        stampHeight
    );

    

    // -----------------------------------------
    // LOCATION INFORMATION
    // -----------------------------------------

    const textX =
        mapX +
        mapWidth +
        Math.round(canvas.width * 0.025);

    let textY =
        stampY +
        Math.round(stampHeight * 0.20);

    const mainFontSize =
        Math.max(
            22,
            Math.round(canvas.width * 0.022)
        );

    const smallFontSize =
        Math.max(
            18,
            Math.round(canvas.width * 0.018)
        );

    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';

    ctx.font =
        `600 ${mainFontSize}px Arial`;

    ctx.fillText(
        ELT_SITE_LOCATION.city,
        textX,
        textY
    );

    textY += mainFontSize * 1.5;

    ctx.font =
        `${smallFontSize}px Arial`;

    ctx.fillText(
        ELT_SITE_LOCATION.address,
        textX,
        textY
    );

    textY += smallFontSize * 1.5;

    ctx.fillText(
        `Lat ${ELT_SITE_LOCATION.latitude}° Long ${ELT_SITE_LOCATION.longitude}°`,
        textX,
        textY
    );

    textY += smallFontSize * 1.5;

    // -----------------------------------------
    // ACTUAL DATE + TIME
    // -----------------------------------------

    const now = new Date();

    const date =
        now.toLocaleDateString(
            'en-GB'
        );

    const time =
        now.toLocaleTimeString(
            'en-US',
            {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            }
        );

    ctx.fillText(
        `${date} ${time} GMT +02:00`,
        textX,
        textY
    );

    // -----------------------------------------
    // CREATE FINAL JPEG
    // -----------------------------------------

    return new Promise(
        (resolve, reject) => {
            canvas.toBlob(
                result => {
                    if (!result) {
                        reject(
                            new Error(
                                'Could not create stamped photo.'
                            )
                        );

                        return;
                    }

                    resolve(result);
                },
                'image/jpeg',
                0.92
            );
        }
    );
}
async function uploadReceivingPhoto(
    receivingNo,
    typeId,
    stampedImage,
    gpsData,
    locationData
) {

    if (
        !receivingNo ||
        !typeId ||
        !stampedImage
    ) {
        throw new Error(
            'Missing receiving photo upload data.'
        );
    }

    const blob =
        dataUrlToBlob(
            stampedImage
        );

    const safeType =
        String(typeId)
            .toLowerCase()
            .replace(
                /[^a-z0-9]+/g,
                '-'
            )
            .replace(
                /^-+|-+$/g,
                ''
            );

    const storagePath =
        `${receivingNo}/${safeType}.jpg`;


        
    const {
        error: uploadError
    } =
        await supabaseClient
            .storage
            .from(
                'vehicle-receiving-photos'
            )
            .upload(
                storagePath,
                blob,
                {
                    contentType:
                        'image/jpeg',

                    upsert:
                        true
                }
            );

    if (uploadError) {
        throw uploadError;
    }

    const {
        error: metadataError
    } =
        await supabaseClient
            .from(
                'receiving_photos'
            )
            .upsert(
                {
                    receiving_no:
                        receivingNo,

                    photo_type:
                        typeId,

                    storage_path:
                        storagePath,

                    latitude:
                        gpsData?.latitude ??
                        null,

                    longitude:
                        gpsData?.longitude ??
                        null,

                    captured_at:
                        gpsData?.capturedAt ??
                        null,

                    location_text:
                        locationData?.locationText ??
                        null,

                    street_address:
                        locationData?.streetAddress ??
                        null,

                    uploaded_by:
    receivingSession?.user?.id ??
    null
                },
                {
                    onConflict:
                        'receiving_no,photo_type'
                }
            );

    if (metadataError) {
        throw metadataError;
    }

    console.log(
        'Receiving photo uploaded:',
        storagePath
    );

    return storagePath;
}

function isReceivingCloudPhoto(photo) {
  return Boolean(
    photo &&
    typeof photo === 'object' &&
    photo.storagePath
  );
}

function receivingPhotoStoragePath(photo) {
  if (isReceivingCloudPhoto(photo)) {
    return photo.storagePath;
  }

  return '';
}

async function getReceivingPhotoDisplayUrl(photo) {
  if (!photo) return '';

  if (typeof photo === 'string') {
    return photo;
  }

  if (photo.displayUrl) {
    return photo.displayUrl;
  }

  const storagePath =
    receivingPhotoStoragePath(photo);

  if (!storagePath) return '';

  const { data, error } =
    await supabaseClient.storage
      .from('vehicle-receiving-photos')
      .createSignedUrl(storagePath, 3600);

  if (error) {
    console.error('Could not create receiving photo URL:', error);
    return '';
  }

  return data?.signedUrl || '';
}

function compactReceivingStateForStorage(state) {
  const source =
    state || { items: {}, arrivalPhotos: {} };

  const arrivalPhotos =
    Object.fromEntries(
      Object.entries(source.arrivalPhotos || {})
        .map(([typeId, photos]) => [
          typeId,
          (photos || []).map(photo => {
            if (isReceivingCloudPhoto(photo)) {
              return {
                storagePath: photo.storagePath,
                photoType: photo.photoType || typeId
              };
            }

            // Legacy Base64 photos are intentionally omitted from
            // persistent browser/cloud records to prevent quota growth.
            return null;
          }).filter(Boolean)
        ])
    );

  const items =
    Object.fromEntries(
      Object.entries(source.items || {})
        .map(([id, item]) => [
          id,
          {
            ...item,
            photos: (item.photos || [])
              .map(photo => {
                if (isReceivingCloudPhoto(photo)) {
                  return {
                    storagePath: photo.storagePath,
                    photoType: photo.photoType || 'checklist',
                    itemId: photo.itemId || id
                  };
                }
                return null;
              })
              .filter(Boolean)
          }
        ])
    );

  return { items, arrivalPhotos };
}

async function uploadReceivingChecklistPhoto(
  receivingNo,
  itemId,
  imageData
) {
  if (!receivingNo || !itemId || !imageData) {
    throw new Error('Missing receiving checklist photo upload data.');
  }

  const blob = dataUrlToBlob(imageData);

  const safeItem =
    String(itemId)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

  const storagePath =
    `${receivingNo}/checklist/${safeItem}-${Date.now()}.jpg`;

  const { error } =
    await supabaseClient.storage
      .from('vehicle-receiving-photos')
      .upload(storagePath, blob, {
        contentType: 'image/jpeg',
        upsert: false
      });

  if (error) throw error;

  return storagePath;
}

async function deleteReceivingStoredPhoto(photo) {
  const storagePath =
    receivingPhotoStoragePath(photo);

  if (!storagePath) return;

  const { error } =
    await supabaseClient.storage
      .from('vehicle-receiving-photos')
      .remove([storagePath]);

  if (error) {
    console.warn(
      'Could not remove receiving photo from cloud:',
      error
    );
  }
}

async function addArrivalPhoto(typeId, files) {
  const selectedFiles = Array.from(files || []);

  if (!receivingState.arrivalPhotos[typeId]) {
    receivingState.arrivalPhotos[typeId] = [];
  }

  if (
    receivingState.arrivalPhotos[typeId].length >=
    MAX_ARRIVAL_PHOTOS_PER_VIEW
  ) {
    alert(
      'Only one arrival photo is allowed for each required view. Remove the current photo before adding another.'
    );
    return;
  }

  const file = selectedFiles[0];

  if (!file) return;

  try {
    let gpsData = null;
    let locationData = null;

try {

    gpsData =
        await getCurrentGpsPosition();

      locationData =
    await reverseGeocodeLocation(
        gpsData.latitude,
        gpsData.longitude
    );

console.log(
    'Arrival photo location:',
    locationData
);  

    console.log(
        'Arrival photo GPS:',
        gpsData
    );

} catch (gpsError) {

    console.warn(
        'GPS could not be captured:',
        gpsError
    );
}
const capturedDate =
    new Date(
        gpsData?.capturedAt ||
        new Date().toISOString()
    );

const dateTimeText =
    capturedDate.toLocaleString(
        'en-ZA',
        {
            day: '2-digit',
            month: '2-digit',
            year: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
            timeZone:
                'Africa/Johannesburg'
        }
    ) + ' GMT +02:00';

const stampData =
    {
        latitude:
            -26.2338,

        longitude:
            28.042861,

        locationText:
            'Johannesburg, Gauteng, South Africa',

        streetAddress:
            '101 Turffontein Rd, Turffontein, Johannesburg, Gauteng, 2190, South Africa',

        dateTimeText
    };
   
    const image =
    await compressReceivingImage(
        file,
        stampData
    );

const receivingNo =
    document
        .getElementById('receivingNo')
        ?.value
        ?.trim();

const storagePath =
    await uploadReceivingPhoto(
      receivingNo,
      typeId,
      image,
      gpsData,
      locationData
    );

    receivingState.arrivalPhotos[typeId].push({
      storagePath,
      photoType: typeId,
      displayUrl: image
    });

    refreshArrivalPhotos(typeId);
    saveReceivingDraftSilent();
  } catch (error) {
    console.error(error);

    alert(
      `The photo "${file.name}" could not be added.`
    );
  }
}
async function refreshArrivalPhotos(typeId) {
  const box = document.getElementById(`arrival_${typeId}`);
  if (!box) return;

  box.innerHTML = '';

  const photos =
    receivingState.arrivalPhotos[typeId] || [];

  for (let index = 0; index < photos.length; index += 1) {
    const photo = photos[index];
    const displayUrl =
      await getReceivingPhotoDisplayUrl(photo);

    const div = document.createElement('div');
    div.className = 'photo-thumb';
    div.innerHTML =
      `<img src="${displayUrl}" /><button type="button" onclick="removeArrivalPhoto('${typeId}',${index})">Remove</button>`;
    box.appendChild(div);
  }
}

async function removeArrivalPhoto(typeId,index) {
  const photo =
    receivingState.arrivalPhotos[typeId]?.[index];

  await deleteReceivingStoredPhoto(photo);

  receivingState.arrivalPhotos[typeId].splice(index,1);
  refreshArrivalPhotos(typeId);
  saveReceivingDraftSilent();
}

function receivingItemId(item) {
  return `rcv_${item}`.replace(/[^a-z0-9]/gi,'_');
}

function renderReceivingChecklist() {
  const wrap = document.getElementById('receivingChecklist');
  wrap.innerHTML = '';
  RECEIVING_CHECKLIST.forEach(item => {
    const id = receivingItemId(item);
    receivingState.items[id] = receivingState.items[id] || {
      item, status: 'Not Checked', comment: '', photos: []
    };
    const row = document.createElement('div');
    row.className = 'item-row receiving-item-row';
    row.id = `receiving_row_${id}`;
    row.innerHTML = `
      <div class="item-name">${item}</div>
      <select onchange="setReceivingStatus('${id}',this.value)">
        <option>Not Checked</option><option>Pass</option><option>Fail</option><option>N/A</option>
      </select>
      <textarea placeholder="Comment / damage details" oninput="setReceivingComment('${id}',this.value)"></textarea>
      <div><input type="file" accept="image/*" capture="environment" multiple onchange="addReceivingPhotos('${id}',this.files)" /><div id="receiving_photos_${id}" class="photo-list"></div></div>
    `;
    wrap.appendChild(row);
    restoreReceivingRow(id);
  });
}

function restoreReceivingRow(id) {
  const row = document.getElementById(`receiving_row_${id}`);
  if (!row) return;
  const item = receivingState.items[id];
  row.querySelector('select').value = item.status || 'Not Checked';
  row.querySelector('textarea').value = item.comment || '';
  row.classList.toggle('failed', item.status === 'Fail');
  refreshReceivingPhotos(id);
}

function setReceivingStatus(id,status) {
  receivingState.items[id].status = status;
  const row = document.getElementById(`receiving_row_${id}`);
  row.classList.toggle('failed', status === 'Fail');
  calculateReceivingResult();
  saveReceivingDraftSilent();
}

function setReceivingComment(id,comment) {
  receivingState.items[id].comment = comment;
  saveReceivingDraftSilent();
}

async function addReceivingPhotos(id, files) {
  const selectedFiles = Array.from(files || []);

  if (!receivingState.items[id]) return;

  const currentPhotos =
    receivingState.items[id].photos || [];

  const remainingSlots =
    MAX_CHECKLIST_PHOTOS_PER_ITEM -
    currentPhotos.length;

  if (remainingSlots <= 0) {
    alert(
      `A maximum of ${MAX_CHECKLIST_PHOTOS_PER_ITEM} photos is allowed per checklist item.`
    );
    return;
  }

  const filesToAdd =
    selectedFiles.slice(0, remainingSlots);

  if (selectedFiles.length > remainingSlots) {
    alert(
      `Only ${remainingSlots} more photo` +
      `${remainingSlots === 1 ? '' : 's'} can be added to this item.`
    );
  }

  for (const file of filesToAdd) {
    try {
      const image =
        await compressReceivingImage(file);

      const receivingNo =
        receivingField('receivingNo');

      const storagePath =
        await uploadReceivingChecklistPhoto(
          receivingNo,
          id,
          image
        );

      receivingState.items[id].photos.push({
        storagePath,
        photoType: 'checklist',
        itemId: id,
        displayUrl: image
      });

      refreshReceivingPhotos(id);
      saveReceivingDraftSilent();
    } catch (error) {
      console.error(error);

      alert(
        `The photo "${file.name}" could not be added.`
      );
    }
  }
}

async function refreshReceivingPhotos(id) {
  const box = document.getElementById(`receiving_photos_${id}`);
  if (!box) return;

  box.innerHTML = '';

  const photos =
    receivingState.items[id]?.photos || [];

  for (let index = 0; index < photos.length; index += 1) {
    const photo = photos[index];
    const displayUrl =
      await getReceivingPhotoDisplayUrl(photo);

    const div = document.createElement('div');
    div.className = 'photo-thumb';
    div.innerHTML =
      `<img src="${displayUrl}" /><button type="button" onclick="removeReceivingPhoto('${id}',${index})">Remove</button>`;
    box.appendChild(div);
  }
}

async function removeReceivingPhoto(id,index) {
  const photo =
    receivingState.items[id]?.photos?.[index];

  await deleteReceivingStoredPhoto(photo);

  receivingState.items[id].photos.splice(index,1);
  refreshReceivingPhotos(id);
  saveReceivingDraftSilent();
}

function calculateReceivingResult() {
  const items = Object.values(receivingState.items);
  const pass = items.filter(i => i.status === 'Pass').length;
  const fail = items.filter(i => i.status === 'Fail').length;
  const unchecked = items.filter(i => i.status === 'Not Checked').length;
  const assessed = items.length - unchecked;
  const progress = items.length ? Math.round((assessed/items.length)*100) : 0;
  const autoResult = unchecked > 0 ? 'Incomplete' : fail > 0 ? 'Accepted with Damage' : 'Accepted';
  const decision = receivingField('receivingDecision');
  const finalResult = decision && decision !== 'Auto' ? decision : autoResult;

  document.getElementById('receivingPassCount').innerText = pass;
  document.getElementById('receivingFailCount').innerText = fail;
  document.getElementById('receivingUncheckedCount').innerText = unchecked;
  document.getElementById('receivingResult').innerText = finalResult;
  document.getElementById('receivingProgressText').innerText = `${progress}% completed`;
  document.getElementById('receivingProgressFill').style.width = `${progress}%`;

  const detailComplete = ['stockNumber','receivingVin','receivingMake','receivingModel'].some(id => receivingField(id));
  document.getElementById('navReceivingDetails').innerText = detailComplete ? '✓' : '○';
  document.getElementById('navReceivingChecklist').innerText = unchecked === 0 ? '✓' : '○';
  document.getElementById('navReceivingSummary').innerText = receivingField('receivingDamageSummary') || receivingField('receivingComments') ? '✓' : '○';
  document.getElementById('navReceivingSignature').innerText = receivingSignatureHasInk ? '✓' : '○';
  return { pass, fail, unchecked, progress, autoResult, finalResult };
}

function collectReceivingFields() {
  const ids = [
    'receivingNo','receivedDate','receivedTime','receivingController','receivingControllerEmail','receivingLocation',
    'receivingSupplier','stockNumber','receivingMake','receivingModel','receivingVin','receivingEngine','receivingColour',
    'receivingOdometer','transportCompany','driverName','driverContact','deliveryReference','receivingDecision',
    'receivingDamageSummary','receivingComments'
  ];
  return Object.fromEntries(ids.map(id => [id, receivingField(id)]));
}
/* ========= CLOUD RECEIVING SAVE ========= */

async function saveReceivingRecordToCloud(record) {
  if (!receivingSession) {
    console.warn(
      'Cloud save skipped because no user is signed in.'
    );

    return false;
  }

  const fields = record.fields || {};
  const items = record.state?.items || {};

  /*
   * Do not send Base64 photographs into the database.
   * Photographs will be uploaded to Supabase Storage
   * during the next migration step.
   */
  const cloudChecklist = Object.fromEntries(
    Object.entries(items).map(([id, item]) => [
      id,
      {
        item: item.item,
        status: item.status,
        comment: item.comment || '',
        photoCount: (item.photos || []).length
      }
    ])
  );

  const payload = {
    receiving_no: record.receivingNo,
    stock_no: fields.stockNumber || null,
    vin: fields.receivingVin || null,
    make: fields.receivingMake || null,
    model: fields.receivingModel || null,
    received_date: fields.receivedDate || null,
    received_time: fields.receivedTime || null,
    controller: fields.receivingController || null,
    location: fields.receivingLocation || null,
    status: record.status || 'Draft',
    result: record.result || 'Incomplete',
    damage_count: Object.values(items).filter(
      item => item.status === 'Fail'
    ).length,
    report: {
    fields,

    checklist: cloudChecklist,

    damageSummary:
        fields.receivingDamageSummary || '',

    controllerComments:
        fields.receivingComments || '',

    state:
        compactReceivingStateForStorage(
            record.state
        ),

    signature:
        record.signature || null,

    createdAt:
        record.createdAt || null,

    completedAt:
        record.completedAt || null,

    updatedAt:
        record.updatedAt ||
        new Date().toISOString()
},
    updated_at: new Date().toISOString()
  };

  const { error } = await supabaseClient
    .from('receivings')
    .upsert(payload, {
      onConflict: 'receiving_no'
    });

  if (error) {
    console.error(
      'Supabase receiving save failed:',
      error
    );

    const status = document.getElementById(
      'receivingAutosaveStatus'
    );

    if (status) {
      status.innerText =
        'Saved locally — cloud backup failed';
    }

    return false;
  }

  const status = document.getElementById(
    'receivingAutosaveStatus'
  );

  if (status) {
    status.innerText =
      'Saved locally and backed up to cloud at ' +
      new Date().toLocaleTimeString('en-ZA', {
        hour: '2-digit',
        minute: '2-digit'
      });
  }

  return true;
}
function saveReceivingDraftSilent() {
  if (!receivingAppReady) {
    return false;
  }

  if (!receivingField('receivingNo')) {
    document.getElementById(
      'receivingNo'
    ).value = createReceivingNo();
  }

  const fields = collectReceivingFields();

  const signatureCanvas =
    document.getElementById(
      'receivingSignaturePad'
    );

  const signature =
    signatureCanvas &&
    receivingSignatureHasInk
      ? signatureCanvas.toDataURL(
          'image/jpeg',
          0.45
        )
      : '';

  const metrics =
    calculateReceivingResult();

  const previous =
    getReceivingDatabase().find(
      record =>
        record.receivingNo ===
        fields.receivingNo
    );

  const record = {
    receivingNo: fields.receivingNo,
    status:
      previous?.status === 'Completed'
        ? 'Completed'
        : 'Draft',
    result: metrics.finalResult,
    fields,
    state:
      compactReceivingStateForStorage(
        receivingState
      ),
    signature,
    createdAt:
      previous?.createdAt ||
      new Date().toISOString(),
    completedAt:
      previous?.completedAt || null,
    updatedAt:
      new Date().toISOString()
  };

  try {
    /*
     * Store the full record only once,
     * inside the receiving database.
     */
    const saved =
      upsertReceiving(record);

    if (!saved) {
      return false;
    }
saveReceivingRecordToCloud(record);
    /*
     * The active draft now stores only
     * the receiving number, not another
     * complete copy of all photographs.
     */
    localStorage.setItem(
      RECEIVING_DRAFT_KEY,
      fields.receivingNo
    );

    const status =
      document.getElementById(
        'receivingAutosaveStatus'
      );

    if (status) {
      status.innerText =
        'Saved at ' +
        new Date().toLocaleTimeString(
          'en-ZA',
          {
            hour: '2-digit',
            minute: '2-digit'
          }
        );
    }

    renderReceivingLibrary();
    updateReceivingDashboard();

    return true;
  } catch (error) {
    console.error(
      'Receiving draft save failed:',
      error
    );

    if (isStorageQuotaError(error)) {
      showReceivingStorageFullMessage();
    } else {
      alert(
        'The receiving draft could not be saved.'
      );
    }

    return false;
  }
}

function saveReceivingDraft() {
  const saved = saveReceivingDraftSilent();
  alert(saved ? `${receivingField('receivingNo')} saved successfully.` : 'The receiving draft could not be saved.');
}

function loadReceivingRecord(record, scroll = true) {
  receivingAppReady = false;
  receivingState = record.state || {items:{},arrivalPhotos:{}};
  Object.entries(record.fields || {}).forEach(([id,value]) => {
    const element = document.getElementById(id);
    if (element) element.value = value || '';
  });
  if (window.eltSetVehicleMakeModel?.receivingMake) {
    window.eltSetVehicleMakeModel.receivingMake(
      record.fields?.receivingMake || '',
      record.fields?.receivingModel || ''
    );
  }
  renderArrivalPhotos();
  renderReceivingChecklist();
  clearReceivingSignature();
  if (record.signature) restoreReceivingSignature(record.signature);
  receivingAppReady = true;
  calculateReceivingResult();
  localStorage.setItem(RECEIVING_ACTIVE_KEY, record.receivingNo);
  if (scroll) document.getElementById('receivingDetails').scrollIntoView({behavior:'smooth'});
}

function loadLatestReceivingDraft() {
  const receivingNo =
    localStorage.getItem(
      RECEIVING_DRAFT_KEY
    );

  if (!receivingNo) {
    alert(
      'No receiving draft is saved on this device.'
    );
    return;
  }

  const record =
    getReceivingDatabase().find(
      item =>
        item.receivingNo === receivingNo
    );

  if (!record) {
    localStorage.removeItem(
      RECEIVING_DRAFT_KEY
    );

    alert(
      'The saved draft could not be found.'
    );

    return;
  }

  loadReceivingRecord(record);
}

function openReceiving(receivingNo) {
 const record = getAllReceivingRecords().find(r => r.receivingNo === receivingNo);
  if (!record) return alert('Receiving record not found.');
  loadReceivingRecord(record);
}

async function deleteReceiving(receivingNo) {

    if (
        !confirm(
            `Delete receiving ${receivingNo}? This cannot be undone.`
        )
    ) {
        return;
    }

    try {

        // Delete from Supabase first
        const { error } =
            await supabaseClient
                .from('receivings')
                .delete()
                .eq(
                    'receiving_no',
                    receivingNo
                );

        if (error) {
            throw error;
        }

        // Remove any local copy on this device
        const localRecords =
            getReceivingDatabase()
                .filter(
                    record =>
                        record.receivingNo !== receivingNo
                );

        saveReceivingDatabase(
            localRecords
        );

        // Remove from the in-memory cloud list
        receivingCloudRecords =
            receivingCloudRecords
                .filter(
                    record =>
                        record.receivingNo !== receivingNo
                );

        // Remove active/draft references if applicable
        if (
            localStorage.getItem(
                RECEIVING_DRAFT_KEY
            ) === receivingNo
        ) {
            localStorage.removeItem(
                RECEIVING_DRAFT_KEY
            );
        }

        if (
            localStorage.getItem(
                RECEIVING_ACTIVE_KEY
            ) === receivingNo
        ) {
            localStorage.removeItem(
                RECEIVING_ACTIVE_KEY
            );
        }

        renderReceivingLibrary();
        updateReceivingDashboard();

        alert(
            `Receiving ${receivingNo} deleted successfully.`
        );

    } catch (error) {

        console.error(
            'Could not delete receiving:',
            error
        );

        alert(
            'The receiving record could not be deleted from the cloud.'
        );
    }
}

function newReceiving() {
  if (!confirm('Start a new receiving inspection? The current record will be saved first.')) return;
  if (receivingAppReady && receivingField('receivingNo')) saveReceivingDraftSilent();
  receivingAppReady = false;
  receivingState = {items:{},arrivalPhotos:{}};
  document.querySelectorAll('#receivingDetails input, #receivingSummarySection textarea').forEach(el => {
    if (!['receivingController','receivingControllerEmail'].includes(el.id)) el.value = '';
  });
  document.getElementById('receivingDecision').value = 'Auto';
  document.getElementById('receivingNo').value = createReceivingNo();
  document.getElementById('receivedDate').valueAsDate = new Date();
  document.getElementById('receivedTime').value = new Date().toTimeString().slice(0,5);
  clearReceivingSignature();
  renderArrivalPhotos();
  renderReceivingChecklist();
  localStorage.removeItem(RECEIVING_DRAFT_KEY);
  receivingAppReady = true;
  calculateReceivingResult();
  saveReceivingDraftSilent();
  document.getElementById('receivingDetails').scrollIntoView({behavior:'smooth'});
}

function validateReceiving() {
  const missingRequired = ['stockNumber','receivingVin','receivingMake','receivingModel','receivingController'].filter(id => !receivingField(id));
  if (missingRequired.length) return alert('Please complete Stock Number, VIN, Make, Model and Receiving Controller.'), false;
  const failedInvalid = Object.values(receivingState.items).filter(i => i.status === 'Fail' && (!i.comment.trim() || !i.photos.length));
  if (failedInvalid.length) return alert('Every failed checklist item requires a comment and at least one photo.'), false;
  const missingArrival = ARRIVAL_PHOTO_TYPES.filter(t => t.required && !(receivingState.arrivalPhotos[t.id] || []).length);
  if (missingArrival.length) return alert(`Please add the required arrival photos: ${missingArrival.map(x=>x.label).join(', ')}.`), false;
  if (!receivingSignatureHasInk) return alert('Please capture the receiving controller signature.'), false;
  return true;
}

function initReceivingSignature() {
  const canvas = document.getElementById('receivingSignaturePad');
  const ctx = canvas.getContext('2d');
  let drawing = false;
  const pos = e => {
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches ? e.touches[0] : e;
    return {x:(touch.clientX-rect.left)*(canvas.width/rect.width), y:(touch.clientY-rect.top)*(canvas.height/rect.height)};
  };
  const start = e => {drawing=true; const p=pos(e); ctx.beginPath(); ctx.moveTo(p.x,p.y); e.preventDefault();};
  const move = e => {if(!drawing)return; const p=pos(e); ctx.lineWidth=2; ctx.lineCap='round'; ctx.lineTo(p.x,p.y); ctx.stroke(); receivingSignatureHasInk=true; calculateReceivingResult(); e.preventDefault();};
  const end = () => drawing=false;
  canvas.addEventListener('mousedown',start); canvas.addEventListener('mousemove',move); window.addEventListener('mouseup',end);
  canvas.addEventListener('touchstart',start); canvas.addEventListener('touchmove',move); canvas.addEventListener('touchend',end);
}

function clearReceivingSignature() {
  const canvas = document.getElementById('receivingSignaturePad');
  canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
  receivingSignatureHasInk=false;
  calculateReceivingResult();
}

function restoreReceivingSignature(dataUrl) {
  if (!dataUrl) return;
  const img = new Image();
  img.onload = () => {
    const canvas = document.getElementById('receivingSignaturePad');
    canvas.getContext('2d').drawImage(img,0,0);
    receivingSignatureHasInk=true;
    calculateReceivingResult();
  };
  img.src=dataUrl;
}

let receivingIsAdministrator=false;
async function refreshReceivingAdministratorAccess(){
  try{
    const {data:auth}=await supabaseClient.auth.getUser();
    if(!auth?.user){receivingIsAdministrator=false;return;}
    const {data,error}=await supabaseClient.from('user_profiles')
      .select('is_admin,is_active').eq('user_id',auth.user.id).single();
    receivingIsAdministrator=!error&&data?.is_admin===true&&data?.is_active===true;
    renderReceivingLibrary();
  }catch(error){receivingIsAdministrator=false;console.error('Receiving admin access check failed:',error);}
}
function renderReceivingLibrary() {
  const body = document.getElementById('receivingLibraryBody');
  const search = receivingField('receivingLibrarySearch').trim().toLowerCase();
  const filter = receivingField('receivingLibraryStatus') || 'all';
 const records = getAllReceivingRecords().filter(record => {
    const f = record.fields || {};
    const haystack = [record.receivingNo,f.stockNumber,f.receivingVin,f.receivingMake,f.receivingModel].join(' ').toLowerCase();
    return (!search || haystack.includes(search)) && (filter === 'all' || (record.status || '').toLowerCase() === filter);
  });
  if (!records.length) {
    body.innerHTML='<tr><td colspan="7" class="empty-library">No saved receiving reports found.</td></tr>';
    return;
  }
  body.innerHTML = records.map(record => {
    const f=record.fields||{};
    return `<tr><td><strong>${record.receivingNo}</strong></td><td>${f.stockNumber||'-'}</td><td>${[f.receivingMake,f.receivingModel].filter(Boolean).join(' ')||'-'}</td><td>${f.receivingVin||'-'}</td><td>${record.result||'-'}</td><td>${record.status||'Draft'}</td><td><button type="button" onclick="openReceiving('${record.receivingNo}')">Open</button> ${receivingIsAdministrator&&record.status==='Completed'?`<button type="button" class="ghost" onclick="recoverCompletedReceivingToPdi('${record.receivingNo}')">Recover to PDI</button>`:''} ${record.status==='Completed'? `<button type="button" class="ghost" onclick="reprintSavedReceivingReport('${record.receivingNo}')">View / Print Report</button>`:''} <button type="button" class="ghost" onclick="deleteReceiving('${record.receivingNo}')">Delete</button></td></tr>`;
  }).join('');
}

function updateReceivingDashboard() {
  const records = getAllReceivingRecords();
  document.getElementById('receivingTotalCount').innerText=records.length;
  document.getElementById('receivingDamageCount').innerText=records.filter(r => r.result === 'Accepted with Damage' || r.result === 'Rejected').length;
  document.getElementById('receivingCompletedCount').innerText=records.filter(r => r.status === 'Completed').length;
}

async function buildReceivingReport() {
  const metrics=calculateReceivingResult();

  // Resolve cloud photo references only when the report is built.
  for (const photos of Object.values(receivingState.arrivalPhotos || {})) {
    for (const photo of photos || []) {
      if (isReceivingCloudPhoto(photo) && !photo.displayUrl) {
        photo.displayUrl = await getReceivingPhotoDisplayUrl(photo);
      }
    }
  }

  for (const item of Object.values(receivingState.items || {})) {
    for (const photo of item.photos || []) {
      if (isReceivingCloudPhoto(photo) && !photo.displayUrl) {
        photo.displayUrl = await getReceivingPhotoDisplayUrl(photo);
      }
    }
  }
  const rows=Object.values(receivingState.items).map(i => `<tr><td>${i.item}</td><td>${i.status}</td><td>${i.comment||''}</td><td>${i.photos.length ? `${i.photos.length} photo${i.photos.length===1?'':'s'} attached` : '-'}</td></tr>`).join('');
  const allPhotos=[];
  ARRIVAL_PHOTO_TYPES.forEach(type => (receivingState.arrivalPhotos[type.id]||[]).forEach((p,index)=>allPhotos.push({title:type.label,photo:(p?.displayUrl || p),index:index+1})));
  Object.values(receivingState.items).filter(i=>i.photos.length).forEach(i=>i.photos.forEach((p,index)=>allPhotos.push({title:i.item,photo:(p?.displayUrl || p),index:index+1,status:i.status})));
  const photoHtml=allPhotos.map(p=>`<div class="report-photo-card"><img class="report-photo" src="${p.photo}"/><div class="report-photo-caption"><strong>${p.title}</strong><br>${p.status?`Status: ${p.status}<br>`:''}Photo ${p.index}</div></div>`).join('');
  const report=document.getElementById('receivingReport');
  report.innerHTML=`
    <div class="report-header"><div><h1>New Vehicle Receiving Report</h1><p>ELT Group (PTY) Ltd</p></div><div class="mini-logo">ELT</div></div>
    <table>
      <tr><th>Receiving No.</th><td>${receivingField('receivingNo')}</td><th>Date / Time</th><td>${receivingField('receivedDate')} ${receivingField('receivedTime')}</td></tr>
      <tr><th>Stock No.</th><td>${receivingField('stockNumber')}</td><th>Supplier / OEM</th><td>${receivingField('receivingSupplier')}</td></tr>
      <tr><th>Make</th><td>${receivingField('receivingMake')}</td><th>Model</th><td>${receivingField('receivingModel')}</td></tr>
      <tr><th>VIN</th><td>${receivingField('receivingVin')}</td><th>Engine No.</th><td>${receivingField('receivingEngine')}</td></tr>
      <tr><th>Colour</th><td>${receivingField('receivingColour')}</td><th>Odometer</th><td>${receivingField('receivingOdometer')}</td></tr>
      <tr><th>Branch</th><td>${receivingField('receivingLocation')}</td><th>Controller</th><td>${receivingField('receivingController')}</td></tr>
      <tr><th>Transporter</th><td>${receivingField('transportCompany')}</td><th>Driver</th><td>${receivingField('driverName')} ${receivingField('driverContact')}</td></tr>
      <tr><th>Delivery Reference</th><td>${receivingField('deliveryReference')}</td><th>Result</th><td><strong>${metrics.finalResult}</strong></td></tr>
    </table>
    <h2>Receiving Summary</h2>
    <table><tr><th>Passed</th><td>${metrics.pass}</td><th>Failed</th><td>${metrics.fail}</td></tr><tr><th>Not Checked</th><td>${metrics.unchecked}</td><th>Completion</th><td>${metrics.progress}%</td></tr><tr><th>Damage / Exceptions</th><td colspan="3">${receivingField('receivingDamageSummary').replace(/\n/g,'<br>')||'None recorded'}</td></tr></table>
    <h2>Visual Check Sheet</h2>
    <table><thead><tr><th>Item</th><th>Status</th><th>Comment</th><th>Photo Evidence</th></tr></thead><tbody>${rows}</tbody></table>
    ${photoHtml ? `<h2 class="photo-appendix-heading">Photo Evidence</h2><div class="report-photo-grid">${photoHtml}</div>` : ''}
    <h2>Controller Comments</h2><p>${receivingField('receivingComments').replace(/\n/g,'<br>')||'-'}</p>
    <h2>Receiving Controller Signature</h2><img style="max-width:320px;border:1px solid #999" src="${document.getElementById('receivingSignaturePad').toDataURL()}" />
  `;
  return {report,metrics};
}

async function reprintSavedReceivingReport(receivingNo) {
  const record=getAllReceivingRecords().find(r=>r.receivingNo===receivingNo);
  if(!record||record.status!=='Completed'){
    alert('Only completed Receiving reports can be reprinted.');return;
  }
  const win=window.open('','_blank');
  if(!win){alert('Please allow pop-ups to view the report.');return;}
  win.document.write('<!doctype html><title>Loading saved Receiving report</title><p>Loading saved inspection...</p>');
  win.document.close();
  try{
    // Read-only reconstruction; never save, complete, or transfer the vehicle.
    const originalFields=collectReceivingFields();
    const originalState=receivingState;
    const originalSignature=document.getElementById('receivingSignaturePad')?.toDataURL();
    try{
      for(const [id,value] of Object.entries(record.fields||{})){
        const el=document.getElementById(id);
        if(el&&'value' in el)el.value=value??'';
      }
      receivingState=record.state||{items:{},arrivalPhotos:{}};
      const {report}=await buildReceivingReport();
      win.document.open();
      win.document.write(`<!doctype html><html><head><title>Receiving ${receivingNo}</title><style>
    @page{size:A4;margin:12mm}*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#111827;font-size:12px}.report-header{display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid #003b73;padding-bottom:12px;margin-bottom:18px}.report-header h1{margin:0 0 6px;color:#001e3c;font-size:24px}.mini-logo{color:#003b73;font-size:24px;font-weight:900;border:3px solid #003b73;padding:10px;border-radius:8px}h2{color:#001e3c;margin-top:22px;margin-bottom:8px;border-bottom:2px solid #eaf3ff;padding-bottom:6px;page-break-after:avoid}table{width:100%;border-collapse:collapse;margin:10px 0 18px}th,td{border:1px solid #9ca3af;padding:7px;text-align:left;vertical-align:top;font-size:10px}th{background:#e8edf5}thead{display:table-header-group}tr,img{page-break-inside:avoid}.report-photo-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.report-photo-card{border:1px solid #cbd5e1;border-radius:6px;padding:6px;break-inside:avoid}.report-photo{display:block;width:100%;height:150px;object-fit:contain;background:#f8fafc}.report-photo-caption{padding-top:5px;font-size:9px}.photo-appendix-heading{page-break-before:always}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  \n.report-reprint-toolbar{padding:12px;margin-bottom:16px;background:#e8edf5;border-radius:6px}@media print{.report-reprint-toolbar{display:none}}</style></head><body><div class="report-reprint-toolbar"><button onclick="window.print()">Print / Save as PDF</button></div>${report.innerHTML}</body></html>`);
      win.document.close();
    }finally{
      for(const [id,value] of Object.entries(originalFields)){
        const el=document.getElementById(id);
        if(el&&'value' in el)el.value=value??'';
      }
      receivingState=originalState;
    }
  }catch(error){
    console.error('Saved report retrieval failed:',error);
    win.document.body.textContent='Unable to load saved report: '+(error?.message||'Unknown error');
  }
}

async function generateReceivingReport() {
  if (!validateReceiving()) return;

  // Open immediately while we are still inside the user's click event.
  // After awaiting cloud saves Chrome may block window.open as a popup.
  const printWindow=window.open('','_blank');
  if(!printWindow) {
    alert('Please allow pop-ups for this site so the PDF report can open.');
    return;
  }
  printWindow.document.write('<!DOCTYPE html><html><head><title>Preparing Receiving Report...</title></head><body style="font-family:Arial,sans-serif;padding:32px"><h2>Preparing Receiving Report...</h2><p>Please wait while the receiving record is finalised.</p></body></html>');
  printWindow.document.close();

  /*
   * Finalise Receiving BEFORE rendering the report.
   * Printing is presentation only; it must never control workflow state.
   */
  let report, metrics;
  try {
    ({report,metrics}=await buildReceivingReport());
  } catch(error) {
    console.error('Receiving report preparation failed:',error);
    try {printWindow.close();} catch(_) {}
    alert('Could not prepare Receiving report: '+(error?.message||'Unknown error'));
    return;
  }
  const fields=collectReceivingFields();
  const records=getReceivingDatabase();
  const index=records.findIndex(
    r=>r.receivingNo===fields.receivingNo
  );

  const record={
    receivingNo:fields.receivingNo,
    status:'Completed',
    result:metrics.finalResult,
    fields,
    state:compactReceivingStateForStorage(receivingState),
    signature:document.getElementById('receivingSignaturePad').toDataURL(),
    createdAt:index>=0
      ? records[index].createdAt
      : new Date().toISOString(),
    completedAt:new Date().toISOString(),
    updatedAt:new Date().toISOString()
  };

  try {
    if(index>=0) records[index]=record;
    else records.push(record);

    saveReceivingDatabase(records);

    const cloudSaved=
      await saveReceivingRecordToCloud(record);

    if(!cloudSaved) {
      throw new Error(
        'Receiving completion could not be saved to the cloud.'
      );
    }

    // saveReceivingRecordToCloud is wrapped by the Waiting Orders integration,
    // which performs the PDI handover once. Never repeat it here.

    localStorage.setItem(
      RECEIVING_DRAFT_KEY,
      record.receivingNo
    );

    await syncReceivingDatabaseFromSupabase();
    renderReceivingLibrary();
    updateReceivingDashboard();
  } catch(error) {
    console.error('Receiving completion failed:',error);
    try { printWindow.close(); } catch (_) {}
    alert(
      'The receiving inspection could not be completed and moved into PDI. ' +
      (error?.message || 'Please try again.')
    );
    return;
  }

  printWindow.document.open();
  printWindow.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${receivingField('receivingNo')}</title><style>
    @page{size:A4;margin:12mm}*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#111827;font-size:12px}.report-header{display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid #003b73;padding-bottom:12px;margin-bottom:18px}.report-header h1{margin:0 0 6px;color:#001e3c;font-size:24px}.mini-logo{color:#003b73;font-size:24px;font-weight:900;border:3px solid #003b73;padding:10px;border-radius:8px}h2{color:#001e3c;margin-top:22px;margin-bottom:8px;border-bottom:2px solid #eaf3ff;padding-bottom:6px;page-break-after:avoid}table{width:100%;border-collapse:collapse;margin:10px 0 18px}th,td{border:1px solid #9ca3af;padding:7px;text-align:left;vertical-align:top;font-size:10px}th{background:#e8edf5}thead{display:table-header-group}tr,img{page-break-inside:avoid}.report-photo-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.report-photo-card{border:1px solid #cbd5e1;border-radius:6px;padding:6px;break-inside:avoid}.report-photo{display:block;width:100%;height:150px;object-fit:contain;background:#f8fafc}.report-photo-caption{padding-top:5px;font-size:9px}.photo-appendix-heading{page-break-before:always}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  </style></head><body>${report.innerHTML}</body></html>`);
  printWindow.document.close();

  const printWhenReady=async()=>{
    // Do not wait indefinitely for a photo that mobile browsers cannot decode.
    await Promise.race([
      Promise.all(Array.from(printWindow.document.images).map(img=>
        img.complete ? Promise.resolve() :
        new Promise(resolve=>{img.onload=resolve;img.onerror=resolve;})
      )),
      new Promise(resolve=>setTimeout(resolve,8000))
    ]);
    setTimeout(()=>{
      try {
        printWindow.focus();
        printWindow.print();
      } catch(error) {
        console.error('Receiving print dialog failed:',error);
      }
    },350);
  };

  if(printWindow.document.readyState==='complete') {
    printWhenReady();
  } else {
    printWindow.onload=printWhenReady;
  }
}

function emailReceivingReport() {
  const metrics = calculateReceivingResult();

  const isMobile =
    /Android|iPhone|iPad|iPod/i.test(
      navigator.userAgent
    );

  const emailSeparator = isMobile ? ',' : ';';

  const to = RECEIVING_EMAIL_RECIPIENTS.join(emailSeparator);

  const subject = encodeURIComponent(
    `New Vehicle Receiving Report - ${receivingField('receivingNo')} - ${receivingField('receivingVin')}`
  );

  const body = encodeURIComponent(
    `Good day,

Please find the new vehicle receiving report details below.

Receiving No: ${receivingField('receivingNo')}
Stock No: ${receivingField('receivingStockNo')}
Vehicle: ${receivingField('receivingMake')} ${receivingField('receivingModel')}
VIN: ${receivingField('receivingVin')}
Result: ${metrics.finalResult}
Failed Items: ${metrics.failed}

Please attach the saved PDF report before sending.`
  );

  window.location.href =
    `mailto:${to}?subject=${subject}&body=${body}`;
}

setInterval(()=>saveReceivingDraftSilent(),30000);
document.addEventListener('input',event=>{if(event.target.closest('main'))saveReceivingDraftSilent();});
document.addEventListener('change',event=>{if(event.target.closest('main')){calculateReceivingResult();saveReceivingDraftSilent();}});
document.getElementById('receivingLibrarySearch')?.addEventListener('input',renderReceivingLibrary);
document.getElementById('receivingLibraryStatus')?.addEventListener('change',renderReceivingLibrary);

initReceivingCloudAccess();

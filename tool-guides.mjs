import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const guides = {
  "compress-image": [
    "How to reduce image size in KB",
    "Use this free online photo compressor to reduce the file size of a JPG. Set a maximum size in KB, then check the downloaded image for clarity. Use a preset for 10, 15, 20, 25, 30, 50, 100 or 200 KB if your upload has a specific limit.",
    "compress-image-to-10kb",
    "compress-image-to-15kb",
    "compress-image-to-20kb",
    "compress-image-to-25kb",
    "compress-image-to-30kb",
    "compress-image-to-50kb",
    "compress-image-to-100kb",
    "compress-image-to-200kb"
  ],
  "compress-image-to-20kb": [
    "Make a photo or signature under 20 KB",
    "Use the 20 KB photo compressor when an upload has a maximum file size. The result can be smaller than 20 KB; if your application also has a minimum, check both limits. Use the signature resizer first if the form specifies dimensions.",
    "signature-resizer"
  ],
  "resize-image": [
    "Resize a photo in pixels",
    "Enter a width and height to change image dimensions, such as 100 × 100, 150 × 150, 200 × 200 or 300 × 300 pixels. For an online application, match the dimensions in the official notice. Pixel dimensions and file size in KB are different requirements.",
    "resize-image-100x100",
    "resize-image-150x150",
    "resize-image-200x200",
    "resize-image-300x300",
    "compress-image"
  ],
  "resize-image-150x150": [
    "When to use a 150 × 150 photo",
    "Use this preset when a profile picture or online form calls for a square image exactly 150 by 150 pixels. Check the crop and separately check the file size if the form has a KB limit.",
    "compress-image"
  ],
  "signature-resizer": [
    "Resize and compress a signature for an online form",
    "If your form specifically asks for a 140 × 60 pixel signature, enter 140 as the width and 60 as the height. If a form also gives a 10–20 KB or 20–50 KB range, set its exact maximum in this signature tool’s optional KB field while retaining the required pixel dimensions. The limit is a maximum, not a guaranteed minimum or exact size. Check the downloaded dimensions, byte count and readability; if the output is below the minimum or cannot fit the cap, use a clearer original and process again. Do not run the fixed-size result through the separate dimensions-reducing compressor. For SSC, Railway/RRB and Rajasthan government job applications, follow the exact requirements in the current official notice; they can differ by form.",
    "compress-image-to-20kb",
    "compress-image-to-50kb"
  ],
  "passport-photo-maker": [
    "Make a 35 × 45 mm passport-size photo",
    "This free passport photo maker creates a centered 35 × 45 mm layout at 300 DPI. Check the latest official instructions for background, head size, file format and whether a digital or printed photo is needed. The tool does not certify acceptance."
  ],
  "resume-builder": [
    "Build a simple student resume without signing in",
    "Start with your education, skills and one or two useful examples of your work, such as a project or internship. Use your browser's print dialog to save the one-page resume as a PDF. Check the preview before sharing."
  ],
  "image-converter": [
    "Change image file format",
    "Use the image format converter to turn a WebP image into PNG or choose JPG or WebP as the output. PNG is useful when you need to preserve transparency; JPG does not preserve it.",
    "jpg-to-png",
    "png-to-webp",
    "webp-to-jpg"
  ],
  "jpg-to-png": [
    "Convert a JPG to PNG for an editor or form",
    "Save a PNG copy when an app requires PNG. Conversion does not restore detail lost in the original JPG.",
    "image-converter"
  ],
  "png-to-webp": [
    "Convert PNG to WebP for a website",
    "Download a WebP copy and keep the PNG original. Preview transparency and fine edges before replacing an image on your site.",
    "image-converter"
  ],
  "webp-to-jpg": [
    "Save a WebP image as a JPG",
    "Use JPG when a form will not accept WebP. If you need transparency, use the image converter and select PNG instead.",
    "image-converter"
  ],
  "jpg-to-pdf": [
    "Turn photos into a PDF",
    "Use JPG to PDF to create a document from your photos, with optional minimum and maximum KB limits. Review the displayed file order and make sure small text is readable in the downloaded file.",
    "compress-pdf"
  ],
  "pdf-to-jpg": [
    "Convert PDF pages to JPG images",
    "Use this PDF-to-JPG tool when a website asks for an image instead of a document. Check text readability before uploading.",
    "jpg-to-pdf"
  ],
  "compress-pdf": [
    "What happens when you reduce PDF file size?",
    "A PDF already inside the selected range is returned unchanged. Larger unsigned scans can be rebuilt at lower quality or resolution; keep signed, encrypted, searchable or editable originals. Confirm the exact file size and every page’s readability."
  ],
  "merge-pdf": [
    "Combine PDF files in order",
    "Add the PDFs in the order you want them to appear and check the first and last pages of the combined file.",
    "split-pdf"
  ],
  "split-pdf": [
    "Extract PDF pages into a new file",
    "Enter page numbers and ranges such as 1–3 and 6 using the tool’s input format. It creates one PDF with the selected pages rather than a separate file for each page.",
    "merge-pdf"
  ],
  "rotate-pdf": [
    "Rotate PDF pages that display sideways",
    "Select the rotation you want and preview the downloaded PDF to check that the pages are upright."
  ],
  "crop-image": [
    "Crop a photo to remove unwanted edges",
    "Trim the part of the picture you don't need, then preview the result. Use the resizer if your form also requires exact pixel dimensions.",
    "resize-image"
  ],
  "rotate-image": [
    "Turn a sideways photo upright",
    "Rotate your image online and check that text and faces are upright before downloading it.",
    "flip-image"
  ],
  "flip-image": [
    "Mirror an image",
    "Use the image flipper to reverse the picture. Check writing and logos before saving so they don't end up backward.",
    "rotate-image"
  ],
  "blur-image": [
    "Soften image detail with blur",
    "Preview the blur before saving. Do not rely on blur alone to hide information that must stay private."
  ],
  "image-brightness": [
    "Brighten or darken a photo",
    "Adjust brightness and preview the lighter and darker parts. Avoid washing out text or white areas.",
    "image-contrast"
  ],
  "image-contrast": [
    "Adjust the difference between light and dark",
    "Use contrast to make an image clearer and check that you can still see details in shadows and highlights.",
    "image-brightness"
  ],
  "remove-image-metadata": [
    "Remove hidden photo metadata from a copy",
    "Save a new image without the original metadata. This doesn't remove visible location details, text or people from the picture."
  ],
  "qr-code-generator": [
    "Turn a URL into a QR code",
    "Enter the full link and create a free QR code. Scan the downloaded code on your phone to check the destination before sharing it."
  ],
  "json-formatter": [
    "Format JSON for easier reading",
    "Use this JSON formatter to add indentation so you can inspect objects and arrays. If formatting fails, look for missing quotes, trailing commas or unmatched brackets."
  ],
  "url-encoder": [
    "Encode text for a URL parameter",
    "Use URL encoding on the parameter value when it contains spaces or punctuation, rather than encoding a full link indiscriminately.",
    "url-decoder"
  ],
  "url-decoder": [
    "Read URL-encoded text",
    "Decode percent-encoded characters to see the original text. Decoding a link is not a safety check.",
    "url-encoder"
  ],
  "base64-encoder": [
    "Encode text as Base64",
    "Base64 changes how text is represented. It is not encryption; don't use it to hide a password.",
    "base64-decoder"
  ],
  "base64-decoder": [
    "Decode Base64 back to text",
    "Paste a Base64 string to read the decoded text. Treat unfamiliar decoded data as untrusted text.",
    "base64-encoder"
  ],
  "uppercase-text": [
    "Convert text to uppercase",
    "Use the uppercase converter for headings or labels, then review acronyms and names before publishing."
  ],
  "lowercase-text": [
    "Convert text to lowercase",
    "Use the lowercase converter to normalize labels or a list. Don't use it on case-sensitive passwords or codes."
  ],
  "title-case": [
    "Convert a heading to title case",
    "Review the output for acronyms and brand names that should keep their original capitalization."
  ],
  "remove-duplicate-lines": [
    "Remove repeated lines from a list",
    "Paste your list to remove duplicate lines. Check the result if entries differ only by spacing or capitalization."
  ],
  "remove-extra-spaces": [
    "Clean up extra spaces in text",
    "Use this tool to tidy pasted text and review the result before changing text that depends on exact spacing."
  ],
  "sort-lines": [
    "Sort text lines for easier scanning",
    "Paste a list with one item per line. Review numbers and mixed-case entries to make sure the order works for you."
  ],
  "reverse-text": [
    "Reverse text online",
    "Use the text reverser to see characters in reverse order. It doesn't translate text or encrypt it."
  ],
  "hi": [
    "फोटो, सिग्नेचर और PDF का साइज़ कैसे कम करें?",
    "अगर फॉर्म में 20 KB की सीमा है, तो फोटो या सिग्नेचर को कंप्रेस करें। अगर फॉर्म पिक्सेल में चौड़ाई और ऊँचाई बताता है, तो पहले फोटो या सिग्नेचर का साइज़ बदलें। फोटो से PDF बनाने या PDF का साइज़ कम करने के बाद फाइल खोलकर साफ़ दिखना जाँचें। पासपोर्ट साइज़ फोटो बनाने से पहले आधिकारिक नियम देखें।",
    "compress-image-to-20kb",
    "signature-resizer",
    "resize-image",
    "jpg-to-pdf",
    "compress-pdf",
    "passport-photo-maker"
  ],
  "compress-image-to-100kb": [
    "Compress an image to 100 KB",
    "Set 100 KB as the maximum JPG size, then preview and download the result. It may be smaller than 100 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image-300x300",
    "resize-image"
  ],
  "compress-image-to-10kb": [
    "Compress an image to 10 KB",
    "Set 10 KB as the maximum JPG size, then preview and download the result. It may be smaller than 10 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image"
  ],
  "compress-image-to-150kb": [
    "Compress an image to 150 KB",
    "Set 150 KB as the maximum JPG size, then preview and download the result. It may be smaller than 150 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image"
  ],
  "compress-image-to-15kb": [
    "Compress an image to 15 KB",
    "Set 15 KB as the maximum JPG size, then preview and download the result. It may be smaller than 15 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image"
  ],
  "compress-image-to-200kb": [
    "Compress an image to 200 KB",
    "Set 200 KB as the maximum JPG size, then preview and download the result. It may be smaller than 200 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image"
  ],
  "compress-image-to-25kb": [
    "Compress an image to 25 KB",
    "Set 25 KB as the maximum JPG size, then preview and download the result. It may be smaller than 25 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image"
  ],
  "compress-image-to-300kb": [
    "Compress an image to 300 KB",
    "Set 300 KB as the maximum JPG size, then preview and download the result. It may be smaller than 300 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image"
  ],
  "compress-image-to-30kb": [
    "Compress an image to 30 KB",
    "Set 30 KB as the maximum JPG size, then preview and download the result. It may be smaller than 30 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image"
  ],
  "compress-image-to-40kb": [
    "Compress an image to 40 KB",
    "Set 40 KB as the maximum JPG size, then preview and download the result. It may be smaller than 40 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image"
  ],
  "compress-image-to-500kb": [
    "Compress an image to 500 KB",
    "Set 500 KB as the maximum JPG size, then preview and download the result. It may be smaller than 500 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image"
  ],
  "compress-image-to-50kb": [
    "Compress an image to 50 KB",
    "Set 50 KB as the maximum JPG size, then preview and download the result. It may be smaller than 50 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image"
  ],
  "compress-image-to-60kb": [
    "Compress an image to 60 KB",
    "Set 60 KB as the maximum JPG size, then preview and download the result. It may be smaller than 60 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image"
  ],
  "compress-image-to-75kb": [
    "Compress an image to 75 KB",
    "Set 75 KB as the maximum JPG size, then preview and download the result. It may be smaller than 75 KB. If an application specifies a minimum file size or required dimensions, check those separately.",
    "resize-image"
  ],
  "resize-image-100x100": [
    "Resize a photo to 100 × 100 pixels",
    "Set the width to 100 and the height to 100, then check the preview. For images with a different shape, pick crop to fill the frame or contain to preserve the edges. Check the downloaded file size separately if you have an upload limit.",
    "compress-image-to-300kb",
    "compress-image"
  ],
  "resize-image-1080x1080": [
    "Resize a photo to 1080 × 1080 pixels",
    "Set the width to 1080 and the height to 1080, then check the preview. For images with a different shape, pick crop to fill the frame or contain to preserve the edges. Check the downloaded file size separately if you have an upload limit.",
    "compress-image"
  ],
  "resize-image-1080x1920": [
    "Resize a photo to 1080 × 1920 pixels",
    "Set the width to 1080 and the height to 1920, then check the preview. For images with a different shape, pick crop to fill the frame or contain to preserve the edges. Check the downloaded file size separately if you have an upload limit.",
    "compress-image"
  ],
  "resize-image-200x200": [
    "Resize a photo to 200 × 200 pixels",
    "Set the width to 200 and the height to 200, then check the preview. For images with a different shape, pick crop to fill the frame or contain to preserve the edges. Check the downloaded file size separately if you have an upload limit.",
    "compress-image"
  ],
  "resize-image-300x300": [
    "Resize a photo to 300 × 300 pixels",
    "Set the width to 300 and the height to 300, then check the preview. For images with a different shape, pick crop to fill the frame or contain to preserve the edges. Check the downloaded file size separately if you have an upload limit.",
    "compress-image"
  ],
  "resize-image-600x600": [
    "Resize a photo to 600 × 600 pixels",
    "Set the width to 600 and the height to 600, then check the preview. For images with a different shape, pick crop to fill the frame or contain to preserve the edges. Check the downloaded file size separately if you have an upload limit.",
    "compress-image"
  ]
};
const questions = {
  'compress-image-to-300kb': [
    ['How do I convert a JPG to between 100 and 300 KB?', 'Choose the original photo and set 300 as the maximum. Check the output size before submitting. If the result is below 100 KB, try a higher-resolution original. This tool sets a ceiling and does not pad small files.'],
    ['Why does a 300 KB photo exceed the upload limit?', 'This tool uses decimal KB: the default caps output at 300,000 bytes. If the form still rejects the file, check its minimum size, accepted file types and required dimensions.']
  ],
  'resize-image-300x300': [
    ['Can I resize a picture to 300 × 365 pixels here?', 'Yes. Keep Width at 300, change Height to 365 and select Process. Choose contain to preserve the edges, or crop to fill the portrait frame. Check the preview before downloading.'],
    ['How can I keep a face centered in a 300 × 300 photo?', 'Start with a photo that has space around the face. Preview the square crop and check the top of the head and chin. If either is clipped, switch to contain or crop the original manually first.']
  ],
  'compress-image': [
    ['Why did a 20 KB upload fail?', 'Check the downloaded JPG itself. A 20 KB preset sets a maximum and may produce a file below the form’s minimum. Check both limits, the required extension, and the pixel dimensions before uploading.'],
    ['Should I resize or compress first?', 'If the form specifies width and height, resize to those pixels first. Compress the resized file next. The compressor can reduce dimensions when necessary, so recheck width and height after downloading.'],
    ['How do I keep text readable?', 'Start from the original image and use the largest file size the form permits. Open the result at full size and check that letters and signature strokes are clear.']
  ],
  'resize-image': [
    ['Crop, contain or stretch?', 'Crop fills the requested frame and may remove edges. Contain keeps the full image but can leave padding. Stretch fills the frame by changing the proportions. Preview the face or signature before downloading.'],
    ['Will changing DPI set the required pixel size?', 'DPI describes print density. If an upload asks for 150 × 150 pixels, enter those dimensions directly and check the exported file. A KB limit is a separate requirement.']
  ],
  'compress-image-to-20kb': [
    ['How do I check whether the photo is within the allowed range?', 'After downloading, open the file properties and compare its size and dimensions with the application notice. A file below 20 KB can still be rejected if the portal has a minimum size or requires different dimensions.']
  ],
  'signature-resizer': [
    ['How do I avoid clipping the signature?', 'Start with a well-lit scan on plain paper. Leave a small margin around the writing, then use the preview to check all strokes. Use the width and height specified by the application.'],
    ['The dimensions are right. Why does the form still reject the file?', 'Check the format and byte-size range in the current notice. Download the required image format, then check the resulting width and height again if you compress it.']
  ],
  'passport-photo-maker': [
    ['What does 35 × 45 mm at 300 DPI mean?', 'It corresponds to approximately 413 × 531 pixels. Use the millimetre dimensions for print instructions and follow any separately specified pixel dimensions for digital uploads.'],
    ['What should I check before printing?', 'Print at actual size, avoid fit-to-page scaling, and measure the printed photo. Confirm the required background and face position with the issuing authority before submitting it.']
  ],
  'hi': [
    ['ऑनलाइन फॉर्म के लिए फोटो कैसे तैयार करें?', 'पहले भर्ती नोटिस में चौड़ाई, ऊँचाई, फाइल फॉर्मेट और न्यूनतम व अधिकतम KB देखें। पहले पिक्सेल सेट करें, फिर जरूरत हो तो फोटो कंप्रेस करें। डाउनलोड के बाद दोनों माप दोबारा जाँचें।'],
    ['20 KB की फोटो फिर भी अपलोड क्यों नहीं होती?', '20 KB टूल अधिकतम आकार तय करता है। फाइल तय न्यूनतम सीमा से छोटी हो सकती है। JPG की जरूरत हो तो एक्सटेंशन और फाइल फॉर्मेट जाँचें।'],
    ['सिग्नेचर साफ कैसे रखें?', 'सफेद कागज की साफ फोटो या स्कैन लें। क्रॉप करते समय चारों तरफ थोड़ी जगह छोड़ें और डाउनलोड से पहले देखें कि कोई स्ट्रोक कट तो नहीं रहा।'],
    ['PDF का आकार कम करने के बाद क्या जाँचें?', 'डाउनलोड किया PDF खोलकर पन्नों की संख्या, क्रम और छोटे अक्षरों की पढ़ने की क्षमता जाँचें। फिर फाइल का नया आकार पोर्टल की सीमा से मिलाएँ।']
  ]
};
const linkNames = {
  'compress-image': 'Photo compressor', 'compress-image-to-20kb': 'Compress to 20 KB',
  'signature-resizer': 'Signature resizer', 'resize-image': 'Resize by pixels',
  'jpg-to-pdf': 'Photo to PDF', 'compress-pdf': 'PDF compressor',
  'hi': 'फोटो और PDF टूल्स की हिंदी गाइड', 'passport-photo-maker': 'Passport photo maker',
  'image-converter': 'Image format converter', 'jpg-to-png': 'JPG to PNG',
  'png-to-webp': 'PNG to WebP', 'webp-to-jpg': 'WebP to JPG', 'split-pdf': 'Extract PDF pages',
  'merge-pdf': 'Merge PDFs', 'image-contrast': 'Adjust contrast', 'image-brightness': 'Adjust brightness',
  'flip-image': 'Flip an image', 'rotate-image': 'Rotate an image',
  'url-encoder': 'URL encoder', 'url-decoder': 'URL decoder',
  'base64-encoder': 'Base64 encoder', 'base64-decoder': 'Base64 decoder'
};
const hindiLinkNames = {
  'compress-image-to-20kb': 'फोटो 20 KB करें', 'signature-resizer': 'सिग्नेचर का साइज़ बदलें',
  'resize-image': 'फोटो का साइज़ बदलें', 'jpg-to-pdf': 'फोटो से PDF बनाएं',
  'compress-pdf': 'PDF का साइज़ कम करें', 'passport-photo-maker': 'पासपोर्ट साइज़ फोटो बनाएं'
};
const titles = {
  'compress-image': 'Free Online Image Compressor: Reduce JPG Size in KB | ToolNova',
  'resize-image': 'Resize Image Online: Change Width and Height in Pixels | ToolNova',
  'compress-pdf': 'Compress PDF Online: Reduce PDF File Size | ToolNova',
  'split-pdf': 'Split PDF Online: Extract Selected Pages | ToolNova',
  'resume-builder': 'Free Online Resume Builder Without Login | ToolNova'
};
const esc = (s) => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function label(target, slug) {
  if (slug === 'hi') return hindiLinkNames[target];
  if (linkNames[target]) return linkNames[target];
  const kb = target.match(/^compress-image-to-(\d+)kb$/);
  if (kb) return 'Compress to ' + kb[1] + ' KB';
  const pixels = target.match(/^resize-image-(\d+)x(\d+)$/);
  if (pixels) return 'Resize to ' + pixels[1] + ' × ' + pixels[2] + ' px';
  throw new Error('No link label for ' + target);
}
export async function addToolGuides(output) {
  for (const [slug, [heading, paragraph, ...links]] of Object.entries(guides)) {
    const file = join(output, slug, 'index.html');
    let html = await readFile(file, 'utf8');
    if (!html.includes('</main>')) throw new Error('Tool page has no main element: ' + slug);
    const list = links.length
      ? '<ul>' + links.map(target => '<li><a href="/' + target + '/">' + esc(label(target,slug)) + '</a></li>').join('') + '</ul>'
      : '';
    const pageQuestions = [...(questions[slug] || [])];
    const preset = slug.match(/^compress-image-to-(\d+)kb$/);
    if (preset && html.includes('id="cap"') && !html.includes('data-unit="decimal"')) {
      const size = Number(preset[1]);
      const strict = Math.floor(size * 1000 / 1024);
      pageQuestions.push([
        'What if the upload form rejects a ' + size + ' KB JPG?',
        'Check the byte limit in the form. This preset allows up to ' + (size * 1024).toLocaleString('en-US') + ' bytes. For a strict ' + (size * 1000).toLocaleString('en-US') + '-byte limit, set the maximum to ' + strict + ' KB and check that the result also meets the minimum size.'
      ]);
    }
    const reference = preset
      ? '<p>For the difference between decimal and binary file sizes, see <a href="https://physics.nist.gov/cuu/Units/binary.html">NIST’s guide to kilobytes and kibibytes</a>.</p>'
      : '';
    const faq = pageQuestions.length
      ? '<h3>' + (slug === 'hi' ? 'फॉर्म अपलोड से जुड़े सवाल' : 'Application upload questions') + '</h3>' +
        pageQuestions.map(([question, answer]) => '<details><summary>' + esc(question) + '</summary><p>' + esc(answer) + '</p></details>').join('')
      : '';
    const hindi = pageQuestions.length && slug !== 'hi'
      ? '<p><a href="/hi/" lang="hi">फॉर्म के लिए फोटो, सिग्नेचर और PDF की हिंदी गाइड</a></p>'
      : '';
    const section = '<section class="panel" aria-labelledby="tool-guide"><h2 id="tool-guide">' + esc(heading) + '</h2><p>' + esc(paragraph) + '</p>' + list + faq + reference + hindi + '</section>';
    html = html.replace('</main>', section + '</main>');
    if (titles[slug]) html = html.replace(/<title>[^<]*<\/title>/, '<title>' + esc(titles[slug]) + '</title>');
    await writeFile(file, html);
  }
}

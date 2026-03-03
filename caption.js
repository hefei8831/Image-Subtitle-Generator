;(function(){
  const qs = s => document.querySelector(s)

  const fileInput = qs('#fileInput')
  const fileName = qs('#fileName')
  const lineHeightInput = qs('#lineHeight')
  const fontSizeInput = qs('#fontSize')
  const fontColorInput = qs('#fontColor')
  const strokeColorInput = qs('#strokeColor')
  const fontFamilySelect = qs('#fontFamily')
  const fontWeightSelect = qs('#fontWeight')
  const linesInput = qs('#lines')
  const btnRender = qs('#btnRender')
  const btnSave = qs('#btnSave')
  const canvas = qs('#canvas')
  const toast = qs('#toast')

  const ctx = canvas.getContext('2d')
  const maxSize = 20 * 1024 * 1024

  let image = null
  let baseWidth = 0
  let baseHeight = 0
  let hasRendered = false
  let bottomColor = 'rgba(0,0,0,0.85)'

  function getNumber(input, def, min, max){
    const v = parseInt(input.value, 10)
    if (isNaN(v)) return def
    if (min != null && v < min) return min
    if (max != null && v > max) return max
    return v
  }

  function computeBottomAverageColor(){
    if (!image || !baseWidth || !baseHeight) return
    const sampleHeight = Math.min(40, baseHeight)
    const off = document.createElement('canvas')
    off.width = baseWidth
    off.height = sampleHeight
    const octx = off.getContext('2d')
    octx.drawImage(
      image,
      0, baseHeight - sampleHeight,
      baseWidth, sampleHeight,
      0, 0,
      baseWidth, sampleHeight
    )
    const data = octx.getImageData(0, 0, baseWidth, sampleHeight).data
    let r = 0, g = 0, b = 0, count = 0
    for (let i = 0; i < data.length; i += 4){
      r += data[i]
      g += data[i + 1]
      b += data[i + 2]
      count++
    }
    if (!count) return
    r = Math.round(r / count)
    g = Math.round(g / count)
    b = Math.round(b / count)
    const alpha = 0.9
    bottomColor = `rgba(${r},${g},${b},${alpha})`
  }

  function showToast(){
    if (!toast) return
    toast.classList.remove('hidden')
    setTimeout(() => {
      toast.classList.add('hidden')
    }, 1500)
  }

  function handleFile(e){
    const file = e.target.files && e.target.files[0]
    image = null
    hasRendered = false
    btnRender.disabled = true
    btnSave.disabled = true

    if (!file){
      if (fileName) fileName.textContent = '未选择'
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    if (!/image\/(png|jpe?g|webp)/i.test(file.type)){
      if (fileName) fileName.textContent = '格式不支持'
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    if (file.size > maxSize){
      if (fileName) fileName.textContent = '图片超过 20MB'
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    if (fileName) fileName.textContent = file.name

    const img = new Image()
    img.onload = function(){
      image = img
      baseWidth = img.naturalWidth || img.width
      baseHeight = img.naturalHeight || img.height
      computeBottomAverageColor()
      btnRender.disabled = false
      hasRendered = false
      render()
    }
    img.onerror = function(){
      if (fileName) fileName.textContent = '图片加载失败'
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
    const url = URL.createObjectURL(file)
    img.src = url
  }

  function render(){
    if (!image) return

    const w = baseWidth
    const hImage = baseHeight

    const raw = linesInput.value.split('\n').map(s => s.trim()).filter(Boolean)
    const totalLines = raw.length
    const lineHeight = getNumber(lineHeightInput, 80, 24, 200)
    const fontSize = getNumber(fontSizeInput, 40, 12, 160)
    const fontColor = fontColorInput.value || '#ffffff'
    const strokeColor = strokeColorInput.value || '#000000'
    const fontFamily = fontFamilySelect.value || "Arial, sans-serif"
    const fontWeight = fontWeightSelect.value || '400'

    if (totalLines === 0){
      canvas.width = w
      canvas.height = hImage
      ctx.clearRect(0, 0, w, hImage)
      ctx.drawImage(image, 0, 0, w, hImage)
      btnSave.disabled = true
      return
    }

    const captionHeight = totalLines * lineHeight
    const hCanvas = hImage + captionHeight
    if (canvas.width !== w || canvas.height !== hCanvas){
      canvas.width = w
      canvas.height = hCanvas
    }

    ctx.clearRect(0, 0, w, hCanvas)
    ctx.drawImage(image, 0, 0, w, hImage)

    const weightMap = {
      300: '300',
      400: 'normal',
      500: '500',
      600: '600',
      700: 'bold',
      900: '900'
    }
    const fontWeightCss = weightMap[fontWeight] || fontWeight

    ctx.save()
    ctx.font = fontWeightCss + ' ' + fontSize + 'px ' + fontFamily
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 2

    const centerX = w / 2

    for (let i = 0; i < totalLines; i++){
      const top = hImage + i * lineHeight
      const bottom = top + lineHeight
      const centerY = (top + bottom) / 2

      // 1. 背景：用底部平均颜色填满整行，行与行之间完全无缝
      ctx.fillStyle = bottomColor
      ctx.fillRect(0, top, w, lineHeight)

      // 2. 文本：左右 & 上下居中
      const text = raw[i]
      if (text){
        ctx.strokeStyle = strokeColor
        ctx.fillStyle = fontColor
        ctx.strokeText(text, centerX, centerY)
        ctx.fillText(text, centerX, centerY)
      }
    }

    ctx.restore()
    hasRendered = true
    btnSave.disabled = false
  }

  function scheduleRender(){
    if (!image) return
    render()
  }

  function saveImage(){
    if (!hasRendered || !canvas.width || !canvas.height) return
    if (canvas.toBlob){
      canvas.toBlob(function(blob){
        if (!blob) return
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'caption.png'
        document.body.appendChild(a)
        a.click()
        a.remove()
        URL.revokeObjectURL(url)
      }, 'image/png')
    }else{
      const url = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = url
      a.download = 'caption.png'
      document.body.appendChild(a)
      a.click()
      a.remove()
    }
  }

  if (fileInput) fileInput.addEventListener('change', handleFile)
  if (lineHeightInput) lineHeightInput.addEventListener('input', scheduleRender)
  if (fontSizeInput) fontSizeInput.addEventListener('input', scheduleRender)
  if (fontColorInput) fontColorInput.addEventListener('input', scheduleRender)
  if (strokeColorInput) strokeColorInput.addEventListener('input', scheduleRender)
  if (fontFamilySelect) fontFamilySelect.addEventListener('change', scheduleRender)
  if (fontWeightSelect) fontWeightSelect.addEventListener('change', scheduleRender)
  if (linesInput) linesInput.addEventListener('input', scheduleRender)
  if (btnRender) btnRender.addEventListener('click', function(){
    if (!image) return
    render()
    showToast()
  })
  if (btnSave) btnSave.addEventListener('click', saveImage)
})()


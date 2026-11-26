/// <reference path="../pb_data/types.d.ts" />
migrate(
  (app) => {
    // publications: campo 'media' (file multi-select até 10 arquivos) —
    // carrossel de fotos JPG/PNG/WEBP OU 1 vídeo MP4 (validação client-side
    // garante a exclusividade vídeo/carrossel; o campo aceita os dois tipos).
    const publications = app.findCollectionByNameOrId('publications')
    if (!publications.fields.getByName('media')) {
      publications.fields.add(
        new FileField({
          name: 'media',
          maxSelect: 10,
          maxSize: 52428800, // 50 MB (vídeo)
          mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4'],
          thumbs: ['200x200', '400x400'],
        }),
      )
    }
    app.save(publications)
  },
  (app) => {
    const publications = app.findCollectionByNameOrId('publications')
    const f = publications.fields.getByName('media')
    if (f) publications.fields.removeByName('media')
    app.save(publications)
  },
)

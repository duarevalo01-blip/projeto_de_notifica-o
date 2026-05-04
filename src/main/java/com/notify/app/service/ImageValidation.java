package com.notify.app.service;

final class ImageValidation {

    static final int MAX_BYTES = 350_000;

    private ImageValidation() {}

    /** @return mime image/jpeg ou image/png */
    static String detectMimeOrThrow(byte[] data) {
        if (data == null || data.length < 8) {
            throw new IllegalArgumentException("Ficheiro de imagem inválido");
        }
        if (data.length > MAX_BYTES) {
            throw new IllegalArgumentException("Imagem demasiado grande (máx. ~350 KB)");
        }
        if (data[0] == (byte) 0xFF && data[1] == (byte) 0xD8) {
            return "image/jpeg";
        }
        if (data[0] == (byte) 0x89
                && data[1] == 0x50
                && data[2] == 0x4E
                && data[3] == 0x47) {
            return "image/png";
        }
        throw new IllegalArgumentException("Apenas JPEG ou PNG são aceites");
    }

    static boolean looksLikeImage(byte[] data) {
        try {
            detectMimeOrThrow(data);
            return true;
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    static byte[] readAllOrThrow(org.springframework.web.multipart.MultipartFile file) {
        try {
            byte[] b = file.getBytes();
            if (b.length == 0) {
                throw new IllegalArgumentException("Ficheiro vazio");
            }
            return b;
        } catch (Exception e) {
            throw new IllegalArgumentException("Não foi possível ler o ficheiro");
        }
    }
}

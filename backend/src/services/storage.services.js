import ImageKit from '@imagekit/nodejs'
import { config } from '../config/config.js'

export async function uploadFile({ buffer, fileName, folder = "DivineCapture" }) {
    if (!config.IMAGEKIT_PRIVITE_KEY) {
        throw new Error("ImageKit is not configured; set IMAGEKIT_PRIVITE_KEY to enable uploads")
    }

    const client = new ImageKit({
        privateKey: config.IMAGEKIT_PRIVITE_KEY,
    })

    const result = await client.files.upload({
        file: buffer.toString('base64'),
        fileName,
        folder,
        useBase64: true,
    })

    return result
}
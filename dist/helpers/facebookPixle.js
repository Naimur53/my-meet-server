"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const crypto_1 = __importDefault(require("crypto")); // Node.js crypto library
const hashSHA256 = (value) => {
    return crypto_1.default
        .createHash('sha256')
        .update(value.trim().toLowerCase())
        .digest('hex');
};
const sendToFacebookPixel = (eventName, data) => __awaiter(void 0, void 0, void 0, function* () {
    // const pixelId = config.facebookPixelId ; // Replace with your Pixel ID
    // const accessToken = config.facebookAccessToken; // Replace with your Access Token
    // try {
    //   const response = await axios.post(
    //     `https://graph.facebook.com/v16.0/${pixelId}/events`,
    //     {
    //       data: [
    //         {
    //           event_name: eventName,
    //           event_time: Math.floor(Date.now() / 1000),
    //           user_data: {
    //             email: data.email ? hashSHA256(data.email) : undefined, // Hash email
    //             ph: data.phone ? hashSHA256(data.phone) : undefined, // Hash phone
    //             client_ip_address: data.clientIp, // Optional
    //             client_user_agent: data.userAgent, // Optional
    //           },
    //           custom_data: data.customData, // Any additional data
    //         },
    //       ],
    //     },
    //     {
    //       headers: {
    //         'Content-Type': 'application/json',
    //         Authorization: `Bearer ${accessToken}`,
    //       },
    //     },
    //   );
    //   console.log('Facebook Pixel Event Sent:', response.data);
    // } catch (error: any) {
    //   console.error(
    //     'Error sending event to Facebook Pixel:',
    //     error.response?.data || error.message,
    //   );
    // }
});
exports.default = sendToFacebookPixel;

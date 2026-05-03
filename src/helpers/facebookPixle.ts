import crypto from 'crypto'; // Node.js crypto library

const hashSHA256 = (value: string): string => {
  return crypto
    .createHash('sha256')
    .update(value.trim().toLowerCase())
    .digest('hex');
};

const sendToFacebookPixel = async (eventName: string, data: any) => {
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
};

export default sendToFacebookPixel;

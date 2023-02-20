FROM node:16
RUN mkdir -p /home/ubuntu/jatievip
WORKDIR /home/ubuntu/jatievip
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "start"]

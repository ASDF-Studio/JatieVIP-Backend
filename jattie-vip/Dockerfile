FROM node:16
RUN mkdir -p /home/ubuntu/jatievip
WORKDIR /home/ubuntu/jatievip
COPY package*.json ./
COPY .env.example .env
RUN npm install
COPY . .
EXPOSE 4005
CMD ["npm", "start"]

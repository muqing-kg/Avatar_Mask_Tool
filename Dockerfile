# 使用nginx作为静态文件服务器
FROM nginx:alpine

# 复制静态文件到nginx的默认目录
COPY index.html /usr/share/nginx/html/
COPY app.js /usr/share/nginx/html/
COPY style.css /usr/share/nginx/html/
COPY gif.worker.js /usr/share/nginx/html/
COPY omggif.js /usr/share/nginx/html/
COPY GoogleOne.png /usr/share/nginx/html/

# 复制nginx配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 暴露80端口
EXPOSE 80

# 启动nginx
CMD ["nginx", "-g", "daemon off;"]
